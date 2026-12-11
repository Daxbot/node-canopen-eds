# canopen-eds

This library reads and writes CANopen EDS files. An EDS (Electronic Data
Sheet) is the INI text file that describes the object dictionary of a CANopen
device. CiA 306 defines the format.

The library runs in Node.js and in the browser. It does not use `fs`, `Buffer`
or `EventEmitter`. It takes EDS text as a string and gives EDS text back as a
string, so your code reads and writes the files.

## Related projects

This library is one part of a set of CANopen tools.

- [node-canopen](https://github.com/Daxbot/node-canopen) is a CANopen stack
  for Node.js. It uses this library to load the object dictionary of a device
  from an EDS or DCF file.
- [node-canopen-editor](https://github.com/Daxbot/node-canopen-editor) is an
  editor for EDS, XDD and CANopenNode `OD.h`/`OD.c` files. It runs in the
  browser and as a desktop app. It uses this library to read and write EDS
  files.
- [node-canopen-xdd](https://github.com/Daxbot/node-canopen-xdd) reads and
  writes XDD files (the XML format of CiA 311). It uses the same plain model
  as this library, so you can convert between the two formats. It also
  exports CANopenNode `OD.h`/`OD.c` files.

## Install

```sh
npm install canopen-eds
```

The package includes TypeScript declarations.

## Usage

The library gives you two ways to work with an EDS file. The `Eds` class wraps
the data and has methods for the standard communication objects. The plain
functions `parseEds` and `serializeEds` work on a plain JavaScript object, the
model, with no class around it.

### Create an EDS file

```js
const fs = require('fs');
const { Eds, ObjectType, DataType, AccessType } = require('canopen-eds');

const eds = new Eds({
    fileName:     'widget.eds',
    vendorName:   'Acme',
    vendorNumber: 0x1234,
    productName:  'Widget',
    baudRates:    [250, 500],
});

eds.addEntry(0x2000, {
    parameterName: 'Motor speed',
    objectType:    ObjectType.VAR,
    dataType:      DataType.INTEGER16,
    accessType:    AccessType.READ_WRITE,
    defaultValue:  0,
    pdoMapping:    true,
});

eds.setHeartbeatProducerTime(500);

eds.addTransmitPdo({
    cobId:       0x180,
    eventTime:   100,
    dataObjects: [{ index: 0x2000, subIndex: 0, size: 16 }],
});

fs.writeFileSync('widget.eds', eds.serialize());
```

A new `Eds` includes the mandatory objects 0x1000 (Device type), 0x1001
(Error register) and 0x1018 (Identity). `serialize()` sets the modification
date and time, and writes CRLF line endings as CiA 306 requires.

### Read an EDS file

```js
const fs = require('fs');
const { Eds } = require('canopen-eds');

const eds = Eds.fromText(fs.readFileSync('device.eds', 'utf8'));

console.log(eds.productName);
console.log(eds.getEntry(0x1017));         // by index
console.log(eds.getEntry('Device type'));  // by parameter name
console.log(eds.getTransmitPdos());
```

The `Eds` class has get and set methods for the standard objects. These
include SYNC, TIME, EMCY, heartbeat, identity, SDO parameters and PDOs.
Refer to the doc comments in `source/eds.js` or the declarations in `types/`
for the full list.

`parseEds` does not throw an error for text that is not a valid EDS file. It
returns the parts that it can read, which can be an empty model. Use
`validateEds` to find problems in the result.

### Use the plain model

```js
const { parseEds, serializeEds, validateEds } = require('canopen-eds');

const model = parseEds(text);

for (const finding of validateEds(model)) {
    console.log(finding.severity, finding.index, finding.subIndex, finding.message);
}

const out = serializeEds(model);
```

The model keeps the values as the EDS file stores them. For example, dates
are `MM-DD-YYYY` strings and vendor numbers are `0x...` strings. `eds.model`
gives you the live model of an `Eds`.

`validateEds` returns a list of findings. Each finding has a severity of
`error` or `warning`, the index and sub-index of the object, and a message.

The library also has functions for PDOs on the plain model, for example
`getTxPdos`, `getRxPdos`, `addNewPdo`, `deletePdo` and
`getPdoMappableObjects`. The editor uses these functions.

### Convert between EDS and XDD

```js
const fs = require('fs');
const { parseEds, serializeEds } = require('canopen-eds');
const { parseXdd, serializeXdd } = require('canopen-xdd');

// EDS to XDD
const fromEds = parseEds(fs.readFileSync('device.eds', 'utf8'));
fs.writeFileSync('device.xdd', serializeXdd(fromEds, 'device.xdd'));

// XDD to EDS
const fromXdd = parseXdd(fs.readFileSync('device.xdd', 'utf8'));
fs.writeFileSync('device.eds', serializeEds(fromXdd));
```

### Export CANopenNode source files

The `exportOD` function of
[canopen-xdd](https://github.com/Daxbot/node-canopen-xdd) makes the `OD.h`
and `OD.c` source files of
[CANopenNode](https://github.com/CANopenNode/CANopenNode) V4. It accepts an
`Eds` object or a model from `parseEds`.

```js
const fs = require('fs');
const { Eds } = require('canopen-eds');
const { exportOD } = require('canopen-xdd');

const eds = Eds.fromText(fs.readFileSync('device.eds', 'utf8'));
const { header, source } = exportOD(eds, 'OD');

fs.writeFileSync('OD.h', header);
fs.writeFileSync('OD.c', source);
```

### Use the model with node-canopen

```js
const fs = require('fs');
const { ObjectDictionary } = require('canopen');
const { parseEds, serializeEds } = require('canopen-eds');

const text = fs.readFileSync('device.eds', 'utf8');
const od = new ObjectDictionary(parseEds(text));

const out = serializeEds(od.toModel());
```

The `ObjectDictionary` constructor also accepts an `Eds` object.
`ObjectDictionary.fromFile` reads files with the `.eds` and `.dcf` extensions
through this library.

## Development

```sh
npm test            # run the mocha tests
npm run lint        # run eslint
npm run types       # build the TypeScript declarations in types/
npm run test:types  # build the declarations and type-check the tests
```

## License

MIT. Refer to [LICENSE](LICENSE).
