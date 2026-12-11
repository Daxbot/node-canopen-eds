'use strict';

const chai   = require('chai');
const { parseEds, serializeEds, createEmptyEds, ObjectType, AccessType, DataType } = require('..');
const expect = chai.expect;

/** Build a representative EdsModel covering all relevant object types. */
function buildTestModel() {
    return {
        fileInfo: {
            fileName:         'test.eds',
            fileVersion:      '1',
            fileRevision:     '1',
            edsVersion:       '4.0',
            description:      '',
            creationTime:     '10:00AM',
            creationDate:     '01-01-2024',
            createdBy:        'Test',
            modificationTime: '10:00AM',
            modificationDate: '01-01-2024',
            modifiedBy:       'Test',
        },
        deviceInfo: {
            vendorName:               'Test Vendor',
            vendorNumber:             '0x00000001',
            productName:              'Test Device',
            productNumber:            '0x00000002',
            revisionNumber:           '0x00000000',
            orderCode:                '',
            baudRate10:               false,
            baudRate20:               false,
            baudRate50:               false,
            baudRate125:              false,
            baudRate250:              true,
            baudRate500:              true,
            baudRate800:              false,
            baudRate1000:             false,
            simpleBootUpMaster:       false,
            simpleBootUpSlave:        true,
            granularity:              0,
            dynamicChannelsSupported: 0,
            groupMessaging:           false,
            nrOfRXPDO:                0,
            nrOfTXPDO:                0,
            lssSupported:             false,
        },
        dummyUsage: {},
        comments: ['Test comment'],
        objects: {
            0x1000: {
                parameterName: 'Device type',
                objectType:    ObjectType.VAR,
                dataType:      DataType.UNSIGNED32,
                accessType:    AccessType.READ_ONLY,
                defaultValue:  '0x00000000',
                pdoMapping:    false,
            },
            0x1001: {
                parameterName: 'Error register',
                objectType:    ObjectType.VAR,
                dataType:      DataType.UNSIGNED8,
                accessType:    AccessType.READ_ONLY,
                pdoMapping:    false,
            },
            0x2000: {
                parameterName:   'Read-only UINT32',
                objectType:      ObjectType.VAR,
                dataType:        DataType.UNSIGNED32,
                accessType:      AccessType.READ_ONLY,
                defaultValue:    '0xFF',
                pdoMapping:      false,
                storageLocation: 'FRAM', // ;StorageLocation comment
            },
            0x2001: {
                parameterName: 'Read-write INT32',
                objectType:    ObjectType.VAR,
                dataType:      DataType.INTEGER32,
                accessType:    AccessType.READ_WRITE,
                defaultValue:  '-1',
                pdoMapping:    false,
            },
            0x2002: {
                parameterName: 'Float value',
                objectType:    ObjectType.VAR,
                dataType:      DataType.REAL32,
                accessType:    AccessType.READ_WRITE,
                defaultValue:  '0',
                pdoMapping:    false,
            },
            0x2010: {
                parameterName:   'Test array',
                objectType:      ObjectType.ARRAY,
                storageLocation: 'PERSIST_COMM', // ;StorageLocation on a container
                subObjects: {
                    0: { parameterName: 'Max sub-index', objectType: ObjectType.VAR, dataType: DataType.UNSIGNED8,  accessType: AccessType.READ_ONLY,  pdoMapping: false },
                    1: { parameterName: 'Element 1',    objectType: ObjectType.VAR, dataType: DataType.UNSIGNED16, accessType: AccessType.READ_WRITE, defaultValue: '100', pdoMapping: false },
                    2: { parameterName: 'Element 2',    objectType: ObjectType.VAR, dataType: DataType.UNSIGNED16, accessType: AccessType.READ_WRITE, defaultValue: '200', pdoMapping: false },
                    3: { parameterName: 'Element 3',    objectType: ObjectType.VAR, dataType: DataType.UNSIGNED16, accessType: AccessType.READ_WRITE, defaultValue: '300', pdoMapping: false },
                },
            },
            0x2020: {
                parameterName: 'Test record',
                objectType:    ObjectType.RECORD,
                subObjects: {
                    0: { parameterName: 'Max sub-index', objectType: ObjectType.VAR, dataType: DataType.UNSIGNED8,  accessType: AccessType.READ_ONLY,  pdoMapping: false },
                    1: { parameterName: 'Field A',       objectType: ObjectType.VAR, dataType: DataType.INTEGER32,  accessType: AccessType.READ_ONLY,  pdoMapping: false },
                    2: { parameterName: 'Field B',       objectType: ObjectType.VAR, dataType: DataType.REAL32,    accessType: AccessType.READ_WRITE, defaultValue: '0', pdoMapping: false },
                    3: { parameterName: 'Field C',       objectType: ObjectType.VAR, dataType: DataType.UNSIGNED8,  accessType: AccessType.READ_WRITE, pdoMapping: false },
                },
            },
        },
    };
}

describe('canopen-eds', function () {
    describe('parseEds', function () {
        let reparsed;

        before(function () {
            reparsed = parseEds(serializeEds(buildTestModel()));
        });

        it('should return fileInfo.fileName', function () {
            expect(reparsed.fileInfo.fileName).to.equal('test.eds');
        });

        it('should return deviceInfo.vendorName', function () {
            expect(reparsed.deviceInfo.vendorName).to.equal('Test Vendor');
        });

        it('should return deviceInfo.vendorNumber as a string', function () {
            expect(reparsed.deviceInfo.vendorNumber).to.be.a('string');
            expect(reparsed.deviceInfo.vendorNumber.toLowerCase()).to.include('1');
        });

        it('should parse baud rate booleans', function () {
            expect(reparsed.deviceInfo.baudRate250).to.equal(true);
            expect(reparsed.deviceInfo.baudRate500).to.equal(true);
            expect(reparsed.deviceInfo.baudRate10).to.equal(false);
        });

        it('should parse VAR entries', function () {
            const obj = reparsed.objects[0x2000];
            expect(obj).to.exist;
            expect(obj.parameterName).to.equal('Read-only UINT32');
            expect(obj.objectType).to.equal(ObjectType.VAR);
            expect(obj.dataType).to.equal(DataType.UNSIGNED32);
            expect(obj.accessType).to.equal(AccessType.READ_ONLY);
        });

        it('should preserve defaultValue', function () {
            expect(reparsed.objects[0x2000].defaultValue).to.equal('0xFF');
        });

        it('should parse ARRAY with sub-objects', function () {
            const obj = reparsed.objects[0x2010];
            expect(obj).to.exist;
            expect(obj.objectType).to.equal(ObjectType.ARRAY);
            expect(obj.subObjects[1].dataType).to.equal(DataType.UNSIGNED16);
            expect(obj.subObjects[3].dataType).to.equal(DataType.UNSIGNED16);
        });

        it('should parse RECORD with mixed sub-entry types', function () {
            const obj = reparsed.objects[0x2020];
            expect(obj).to.exist;
            expect(obj.objectType).to.equal(ObjectType.RECORD);
            expect(obj.subObjects[1].parameterName).to.equal('Field A');
            expect(obj.subObjects[1].dataType).to.equal(DataType.INTEGER32);
            expect(obj.subObjects[2].dataType).to.equal(DataType.REAL32);
        });

        it('should parse comments', function () {
            expect(reparsed.comments).to.deep.equal(['Test comment']);
        });
    });

    describe('serializeEds', function () {
        it('should return a string', function () {
            expect(serializeEds(buildTestModel())).to.be.a('string');
        });

        it('should include [FileInfo] section', function () {
            expect(serializeEds(buildTestModel())).to.include('[FileInfo]');
        });

        it('should include [DeviceInfo] section', function () {
            expect(serializeEds(buildTestModel())).to.include('[DeviceInfo]');
        });

        it('should include object index in uppercase hex', function () {
            expect(serializeEds(buildTestModel())).to.include('[2000]');
        });

        it('should include sub-object sections', function () {
            expect(serializeEds(buildTestModel())).to.include('[2010sub1]');
        });

        it('should write CRLF line endings', function () {
            expect(serializeEds(buildTestModel())).to.include('\r\n');
        });
    });

    describe('round-trip', function () {
        let original;
        let reparsed;

        before(function () {
            original = buildTestModel();
            reparsed = parseEds(serializeEds(original));
        });

        it('should preserve all VAR entries', function () {
            for (const idx of [0x1000, 0x2000, 0x2001, 0x2002]) {
                expect(reparsed.objects[idx]).to.exist;
                expect(reparsed.objects[idx].parameterName)
                    .to.equal(original.objects[idx].parameterName);
                expect(reparsed.objects[idx].dataType)
                    .to.equal(original.objects[idx].dataType);
            }
        });

        it('should preserve ARRAY sub-count', function () {
            const subs = reparsed.objects[0x2010].subObjects;
            expect(Object.keys(subs).length).to.equal(4);
        });

        it('should preserve RECORD sub-count', function () {
            const subs = reparsed.objects[0x2020].subObjects;
            expect(Object.keys(subs).length).to.equal(4);
        });

        it('should preserve vendorName', function () {
            expect(reparsed.deviceInfo.vendorName).to.equal('Test Vendor');
        });

        it('should preserve baud rates', function () {
            expect(reparsed.deviceInfo.baudRate250).to.equal(true);
            expect(reparsed.deviceInfo.baudRate500).to.equal(true);
            expect(reparsed.deviceInfo.baudRate10).to.equal(false);
        });

        it('should preserve productName', function () {
            expect(reparsed.deviceInfo.productName).to.equal('Test Device');
        });

        it('should preserve ARRAY sub defaultValues', function () {
            expect(reparsed.objects[0x2010].subObjects[1].defaultValue).to.equal('100');
            expect(reparsed.objects[0x2010].subObjects[2].defaultValue).to.equal('200');
        });

        it('should preserve storageLocation on a VAR (;StorageLocation)', function () {
            expect(reparsed.objects[0x2000].storageLocation).to.equal('FRAM');
        });

        it('should preserve storageLocation on a container', function () {
            expect(reparsed.objects[0x2010].storageLocation).to.equal('PERSIST_COMM');
        });

        it('should omit storageLocation for the default RAM group', function () {
            // 0x2001 has no storageLocation set → should not appear after round-trip
            expect(reparsed.objects[0x2001].storageLocation).to.equal(undefined);
        });

        it('should emit a ;StorageLocation comment line', function () {
            const eds = serializeEds(buildTestModel());
            expect(eds).to.include(';StorageLocation=FRAM');
            expect(eds).to.include(';StorageLocation=PERSIST_COMM');
        });
    });
});

describe('StringLengthMin', function () {
    it('keeps the CANopenNode minimum string length', function () {
        const model = createEmptyEds('Test');
        model.objects[0x1009] = {
            parameterName: 'Manufacturer hardware version',
            objectType: ObjectType.VAR,
            dataType: DataType.VISIBLE_STRING,
            accessType: AccessType.CONSTANT,
            defaultValue: '1.0',
            pdoMapping: false,
            stringLength: 16,
        };
        const text = serializeEds(model);
        expect(text).to.contain(';StringLengthMin=16');
        expect(parseEds(text).objects[0x1009].stringLength).to.equal(16);

        delete model.objects[0x1009].stringLength;
        expect(serializeEds(model)).to.not.contain('StringLengthMin');
    });
});

describe('Eds#model', function () {
    it('gives the live model that serializeEds takes', function () {
        const { Eds } = require('..');
        const eds = new Eds({ vendorName: 'Test Vendor', lssSupported: true });
        const model = eds.model;

        expect(model).to.have.keys(
            'fileInfo', 'deviceInfo', 'dummyUsage', 'comments', 'objects');
        expect(model.deviceInfo.vendorName).to.equal('Test Vendor');
        expect(model.deviceInfo.lssSupported).to.equal(true);
        expect(model.objects[0x1018]).to.not.equal(undefined);

        model.deviceInfo.productName = 'Changed';
        expect(eds.productName).to.equal('Changed');
        expect(parseEds(serializeEds(model)).deviceInfo.productName)
            .to.equal('Changed');
    });
});

describe('CiA 306 value forms', function () {
    /**
     * Make an EDS text with one manufacturer object.
     * @param {string[]} deviceInfo - extra DeviceInfo lines.
     * @param {string[]} object - lines of the [2000] section.
     * @param {string[]} [extra] - extra sections.
     * @returns {string} EDS text.
     */
    function edsText(deviceInfo, object, extra = []) {
        return [
            '[DeviceInfo]', ...deviceInfo, '',
            '[ManufacturerObjects]', 'SupportedObjects=1', '1=0x2000', '',
            '[2000]', 'ParameterName=Test', 'ObjectType=0x7', 'DataType=0x0007',
            'AccessType=rw', ...object, '',
            ...extra,
        ].join('\r\n');
    }

    it('reads a Boolean in each integer form', function () {
        const model = parseEds(edsText(
            ['BaudRate_500=0x1', 'BaudRate_250=0x0', 'SimpleBootUpSlave=01', 'BaudRate_125=1'],
            ['PDOMapping=0x1']));

        expect(model.deviceInfo.baudRate500).to.equal(true);
        expect(model.deviceInfo.baudRate250).to.equal(false);
        expect(model.deviceInfo.simpleBootUpSlave).to.equal(true);
        expect(model.deviceInfo.baudRate125).to.equal(true);
        expect(model.objects[0x2000].pdoMapping).to.equal(true);
    });

    it('reads an octal integer', function () {
        const model = parseEds(edsText(['NrOfRXPDO=012'], ['ObjFlags=03']));
        expect(model.deviceInfo.nrOfRXPDO).to.equal(10);
        expect(model.objects[0x2000].objFlags).to.equal(3);
    });

    it('keeps LSS_Supported through a round trip', function () {
        const model = parseEds(edsText(['LSS_Supported=1'], []));
        expect(model.deviceInfo.lssSupported).to.equal(true);
        expect(parseEds(serializeEds(model)).deviceInfo.lssSupported)
            .to.equal(true);
    });

    it('keeps Factor, Unit, Description and ParameterValue', function () {
        const model = parseEds(edsText([], [
            'DefaultValue=0', 'ParameterValue=0x10', 'Factor=0.1',
            'Unit=mV', 'Description=Supply voltage']));
        const entry = model.objects[0x2000];

        expect(entry.parameterValue).to.equal('0x10');
        expect(entry.factor).to.equal('0.1');
        expect(entry.unit).to.equal('mV');
        expect(entry.description).to.equal('Supply voltage');

        const again = parseEds(serializeEds(model)).objects[0x2000];
        expect(again.parameterValue).to.equal('0x10');
        expect(again.factor).to.equal('0.1');
        expect(again.unit).to.equal('mV');
        expect(again.description).to.equal('Supply voltage');
    });

    it('does not add the DCF keys to an EDS entry', function () {
        const entry = parseEds(edsText([], ['DefaultValue=0'])).objects[0x2000];
        expect(entry).to.not.have.any.keys(
            'parameterValue', 'factor', 'unit', 'description');
    });

    it('keeps the DeviceComissioning section of a DCF', function () {
        const model = parseEds(edsText([], ['DefaultValue=0'], [
            '[DeviceComissioning]', 'NodeID=0x0A', 'NodeName=Node A',
            'Baudrate=500', 'CANopenManager=0', 'LSS_SerialNumber=1234']));

        const expected = {
            nodeId: 10,
            nodeName: 'Node A',
            baudrate: 500,
            canopenManager: false,
            lssSerialNumber: 1234,
        };
        expect(model.deviceComissioning).to.deep.equal(expected);
        expect(parseEds(serializeEds(model)).deviceComissioning)
            .to.deep.equal(expected);
    });

    it('has no DeviceComissioning section for an EDS', function () {
        const model = parseEds(edsText([], ['DefaultValue=0']));
        expect(model).to.not.have.property('deviceComissioning');
        expect(serializeEds(model)).to.not.include('[DeviceComissioning]');
    });

    it('writes Dummy0001 to Dummy0007 for an empty DummyUsage', function () {
        const text = serializeEds(createEmptyEds());
        for (let i = 1; i <= 7; i++) {
            expect(text).to.include(`Dummy000${i}=0`);
        }
        expect(Object.keys(parseEds(text).dummyUsage)).to.have.length(7);
    });
});
