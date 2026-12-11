/*
 * Compile-only test of the generated declarations in the types folder. It
 * uses the package through the "types" field in package.json, as a
 * TypeScript user does. Run it with "npm run test:types".
 */
import {
    Eds,
    parseEds,
    serializeEds,
    validateEds,
    getTxPdos,
    createVarEntry,
    DataType,
    AccessType,
} from '../..';
import type { EdsModel, EdsEntry, Finding, ModelPdo } from '../..';

const model: EdsModel = parseEds('');
const productName: string | undefined = model.deviceInfo.productName;
const entry: EdsEntry | undefined = model.objects[0x1000];
const text: string = serializeEds(model);
const findings: Finding[] = validateEds(model);
const pdos: ModelPdo[] = getTxPdos(model.objects);
const bits: number | undefined = pdos[0]?.mappings[0]?.bits;

const eds = new Eds({ productName: 'Example', baudRates: [125] });
eds.addEntry(0x2000, {
    parameterName: 'Example',
    dataType: DataType.UNSIGNED8,
    accessType: AccessType.READ_WRITE,
});
eds.addReceivePdo(
    { cobId: 0x200, dataObjects: [{ index: 0x2000, subIndex: 0, size: 8 }] },
    { index: 0x1400 },
);

const names: string[] = [];
for (const [index, e] of eds.entries()) {
    names.push(`${index.toString(16)} ${e.parameterName}`);
}

const blank: EdsEntry = createVarEntry();

// @ts-expect-error The model is an object, not text.
serializeEds('text');

// @ts-expect-error An entry must have a parameterName.
eds.addEntry(0x2001, { objectType: 7 });

// @ts-expect-error A PDO must have a cobId.
eds.addReceivePdo({});

// @ts-expect-error The file name is a string.
const fileName: number = model.fileInfo.fileName;

export { productName, entry, text, findings, bits, names, blank, fileName };
