import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020';
import schemaText from '../../src/host/host-protocol-v1.schema.json?raw';
import { abilities } from '../../src/host/caps';
import { createFakeHost } from '../../src/host/fakeHost';

/* A host that draws the way between views and the focus bar itself (caps.chrome): ORBIT leaves out its rail and dock. */
describe('a host that draws its own navigation', () => {
  it('caps.chrome validates against the schema and reaches the abilities', async () => {
    const schema = JSON.parse(schemaText);
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    ajv.addSchema(schema);
    const v = ajv.getSchema(`${schema.$id}#/$defs/handshake`)!;
    const info = await createFakeHost({ editable: true }).handshake();
    const withChrome = { ...info, caps: { ...info.caps, chrome: true } };
    expect(v(withChrome) ? [] : v.errors).toEqual([]);
    expect(abilities(withChrome).chrome).toBe(true);
  });

  it('without the flag ORBIT keeps its own rail and dock', async () => {
    const info = await createFakeHost({ editable: true }).handshake();
    expect(abilities(info).chrome).toBe(false);
    expect(abilities(null).chrome).toBe(false);
  });
});
