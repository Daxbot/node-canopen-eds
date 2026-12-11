/**
 * @file CANopen type definitions.
 * @author Wilkins White
 * @copyright 2024 Daxbot
 */

/**
 * CANopen object types.
 * @enum {number}
 * @see CiA301 "Object code usage" (§7.4.3)
 */
const ObjectType = {
    /** An object with no data fields. */
    NULL: 0,

    /** Large variable amount of data, e.g. executable program code. */
    DOMAIN: 2,

    /** Denotes a type definition such as BOOLEAN, UNSIGNED16, etc. */
    DEFTYPE: 5,

    /** Defines a new record type, e.g. PDO mapping structure. */
    DEFSTRUCT: 6,

    /** A single value such as an UNSIGNED8, INTEGER16, etc. */
    VAR: 7,

    /**
     * A multiple data field object where each data field is a simple variable
     * of the same basic data type, e.g. array of UNSIGNED16. Sub-index 0 of an
     * ARRAY is always UNSIGNED8 and therefore not part of the ARRAY data.
     */
    ARRAY: 8,

    /**
     * A multiple data field object where the data fields may be any
     * combination of simple variables. Sub-index 0 of a RECORD is always
     * UNSIGNED8 and sub-index 255 is always UNSIGNED32 and therefore not part
     * of the RECORD data.
     */
    RECORD: 9,
};

/**
 * CANopen access types.
 *
 * The access rights for a particular object. The viewpoint is from the network
 * into the CANopen device.
 * @enum {string}
 * @see CiA301 "Access usage" (§7.4.5)
 */
const AccessType = {
    /** Read and write access. */
    READ_WRITE: 'rw',

    /** Write only access. */
    WRITE_ONLY: 'wo',

    /** Read only access. */
    READ_ONLY: 'ro',

    /**
     * Read only access. Contents should not change after initialization.
     */
    CONSTANT: 'const',

    /** Read and write access for output objects (process data written to device). */
    READ_WRITE_OUTPUT: 'rww',

    /** Read and write access for input objects (process data read from device). */
    READ_WRITE_INPUT: 'rwr',
};

/**
 * CANopen data types.
 *
 * The static data types are placed in the object dictionary at their specified
 * index for definition purposes only. Simple types may be mapped to an RPDO
 * as a way to define space for data that is not being used by this CANopen
 * device.
 * @enum {number}
 * @see CiA301 "Data type entry usage" (§7.4.7)
 */
const DataType = {
    /** Boolean value (bool). */
    BOOLEAN: 1,

    /** 8-bit signed integer (int8_t). */
    INTEGER8: 2,

    /** 16-bit signed integer (int16_t). */
    INTEGER16: 3,

    /** 32-bit signed integer (int32_t). */
    INTEGER32: 4,

    /** 8-bit unsigned integer (uint8_t). */
    UNSIGNED8: 5,

    /** 16-bit unsigned integer (uint16_t). */
    UNSIGNED16: 6,

    /** 32-bit unsigned integer (uint32_t). */
    UNSIGNED32: 7,

    /** 32-bit floating point (float). */
    REAL32: 8,

    /** Null terminated c-string. */
    VISIBLE_STRING: 9,

    /** Raw character buffer. */
    OCTET_STRING: 10,

    /** Unicode string. */
    UNICODE_STRING: 11,

    /** Time since January 1, 1984.  */
    TIME_OF_DAY: 12,

    /** Time difference.  */
    TIME_DIFFERENCE: 13,

    /** Data of variable length. */
    DOMAIN: 15,

    /** 64-bit floating point (double) */
    REAL64: 17,

    /** 24-bit signed integer. */
    INTEGER24: 16,

    /** 40-bit signed integer. */
    INTEGER40: 18,

    /** 48-bit signed integer. */
    INTEGER48: 19,

    /** 56-bit signed integer. */
    INTEGER56: 20,

    /** 64-bit signed integer (int64_t). */
    INTEGER64: 21,

    /** 24-bit unsigned integer. */
    UNSIGNED24: 22,

    /** 40-bit unsigned integer. */
    UNSIGNED40: 24,

    /** 48-bit unsigned integer. */
    UNSIGNED48: 25,

    /** 56-bit unsigned integer. */
    UNSIGNED56: 26,

    /** 64-bit unsigned integer (uint64_t) */
    UNSIGNED64: 27,

    /** PDO parameter record. */
    PDO_PARAMETER: 32,

    /** PDO mapping parameter record. */
    PDO_MAPPING: 33,

    /** SDO parameter record. */
    SDO_PARAMETER: 34,

    /** Identity record. */
    IDENTITY: 35,
};

/**
 * One object or sub-object of an EDS model.
 *
 * The values are kept as the EDS file writes them. A default value or a
 * limit is usually a string, for example '0x00000000' or '$NODEID+0x600'.
 * @typedef {object} EdsEntry
 * @property {string} parameterName - name of the object.
 * @property {ObjectType} [objectType] - object type (default VAR).
 * @property {DataType} [dataType] - data type. A RECORD or an ARRAY that is
 * not compact has none.
 * @property {AccessType} [accessType] - access rights.
 * @property {string|number} [defaultValue] - default value.
 * @property {string|number} [lowLimit] - minimum value.
 * @property {string|number} [highLimit] - maximum value.
 * @property {boolean|'no'|'default'|'optional'|'TPDO'|'RPDO'} [pdoMapping] -
 * true if the object can be mapped to a PDO. An XDD file gives the direction
 * as a string. The canopen-xdd parser keeps that string.
 * @property {number} [objFlags] - object flags.
 * @property {boolean} [compactSubObj] - true for the compact sub-object format.
 * @property {number} [subNumber] - SubNumber value from the file. The
 * serializer does not use it. It counts the sub-objects again.
 * @property {string} [storageLocation] - CANopenNode storage group. No value
 * means RAM.
 * @property {number} [stringLength] - CANopenNode minimum string length.
 * @property {string} [parameterValue] - value of the object in a DCF file.
 * @property {string} [factor] - scale factor. CiA 306 has no key for it.
 * The key Factor is the one that python-canopen uses.
 * @property {string} [unit] - unit of the value (python-canopen key Unit).
 * @property {string} [description] - description of the object
 * (python-canopen key Description).
 * @property {Record<number, EdsEntry>} [subObjects] - sub-objects by
 * sub-index. Only DEFSTRUCT, ARRAY and RECORD have them.
 * @see CiA306 "Object descriptions" (§4.6.3)
 */

/**
 * The FileInfo section of an EDS model. The parser sets all the fields.
 * @typedef {object} EdsFileInfo
 * @property {string} [fileName]
 * @property {string} [fileVersion]
 * @property {string} [fileRevision]
 * @property {string} [edsVersion] - version of the EDS specification, for example '4.0'.
 * @property {string} [description]
 * @property {string} [creationTime] - "h:mmAM" or "h:mmPM".
 * @property {string} [creationDate] - "MM-DD-YYYY".
 * @property {string} [createdBy]
 * @property {string} [modificationTime] - "h:mmAM" or "h:mmPM".
 * @property {string} [modificationDate] - "MM-DD-YYYY".
 * @property {string} [modifiedBy]
 * @see CiA306 "File information" (§4.4.1)
 */

/**
 * The DeviceInfo section of an EDS model. The parser sets all the fields.
 * @typedef {object} EdsDeviceInfo
 * @property {string} [vendorName]
 * @property {string} [vendorNumber] - vendor-ID as text, for example '0x00000000'.
 * @property {string} [productName]
 * @property {string} [productNumber] - product code as text.
 * @property {string} [revisionNumber] - revision number as text.
 * @property {string} [orderCode]
 * @property {boolean} [baudRate10] - true if the device supports 10 kbit/s.
 * @property {boolean} [baudRate20]
 * @property {boolean} [baudRate50]
 * @property {boolean} [baudRate125]
 * @property {boolean} [baudRate250]
 * @property {boolean} [baudRate500]
 * @property {boolean} [baudRate800]
 * @property {boolean} [baudRate1000]
 * @property {boolean} [simpleBootUpMaster]
 * @property {boolean} [simpleBootUpSlave]
 * @property {number} [granularity] - PDO mapping granularity in bits.
 * @property {number} [dynamicChannelsSupported]
 * @property {boolean} [groupMessaging]
 * @property {number} [nrOfRXPDO] - number of RPDOs.
 * @property {number} [nrOfTXPDO] - number of TPDOs.
 * @property {boolean} [lssSupported]
 * @see CiA306 "General device information" (§4.5.1)
 */

/**
 * The plain model of an EDS file. parseEds and parseXdd return this shape,
 * and serializeEds and serializeXdd take it.
 * @typedef {object} EdsModel
 * @property {EdsFileInfo} fileInfo - FileInfo section.
 * @property {EdsDeviceInfo} deviceInfo - DeviceInfo section.
 * @property {Record<string, boolean|number>} dummyUsage - DummyUsage section,
 * by key, for example { Dummy0005: true }. The canopen-xdd parser gives 1 or
 * 0 as the value.
 * @property {string[]} comments - lines of the Comments section.
 * @property {Record<number, EdsEntry>} objects - objects by index.
 * @property {EdsDeviceComissioning} [deviceComissioning] - DeviceComissioning
 * section of a DCF file. An EDS file has none.
 */

/**
 * The DeviceComissioning section of a DCF file. The section name has the
 * spelling of CiA 306. The parser sets only the keys that the file has.
 * @typedef {object} EdsDeviceComissioning
 * @property {number} [nodeId] - node-ID of the device.
 * @property {string} [nodeName] - name of the node.
 * @property {number} [baudrate] - bit rate in kbit/s.
 * @property {number} [netNumber] - number of the network.
 * @property {string} [networkName] - name of the network.
 * @property {boolean} [canopenManager] - true if the device is the CANopen
 * manager.
 * @property {number} [lssSerialNumber] - serial number (object 0x1018
 * sub-index 4).
 * @see CiA306 "Device Commissioning" (§5.3.3)
 */

/**
 * Object type names by value, e.g. ObjectTypeName[7] is 'VAR'.
 * @type {Record<number, string>}
 */
const ObjectTypeName = Object.fromEntries(
    Object.entries(ObjectType).map(([k, v]) => [v, k])
);

/**
 * Data type names by value, e.g. DataTypeName[6] is 'UNSIGNED16'.
 * @type {Record<number, string>}
 */
const DataTypeName = Object.fromEntries(
    Object.entries(DataType).map(([k, v]) => [v, k])
);

const DATA_TYPE_SIZE = {
    [DataType.BOOLEAN]: 1,
    [DataType.INTEGER8]: 1,
    [DataType.UNSIGNED8]: 1,
    [DataType.INTEGER16]: 2,
    [DataType.UNSIGNED16]: 2,
    [DataType.INTEGER24]: 3,
    [DataType.UNSIGNED24]: 3,
    [DataType.INTEGER32]: 4,
    [DataType.UNSIGNED32]: 4,
    [DataType.REAL32]: 4,
    [DataType.INTEGER40]: 5,
    [DataType.UNSIGNED40]: 5,
    [DataType.INTEGER48]: 6,
    [DataType.UNSIGNED48]: 6,
    [DataType.INTEGER56]: 7,
    [DataType.UNSIGNED56]: 7,
    [DataType.INTEGER64]: 8,
    [DataType.UNSIGNED64]: 8,
    [DataType.REAL64]: 8,
    [DataType.TIME_OF_DAY]: 6,
    [DataType.TIME_DIFFERENCE]: 6,
};

const SIGNED_TYPES = [
    DataType.INTEGER8, DataType.INTEGER16, DataType.INTEGER24,
    DataType.INTEGER32, DataType.INTEGER40, DataType.INTEGER48,
    DataType.INTEGER56, DataType.INTEGER64,
];

const UNSIGNED_TYPES = [
    DataType.UNSIGNED8, DataType.UNSIGNED16, DataType.UNSIGNED24,
    DataType.UNSIGNED32, DataType.UNSIGNED40, DataType.UNSIGNED48,
    DataType.UNSIGNED56, DataType.UNSIGNED64,
];

/**
 * Return the size of a data type in bytes.
 * @param {DataType} type - DataType value.
 * @returns {number|null} null for a type of variable length.
 */
function dataTypeSize(type) {
    return DATA_TYPE_SIZE[type] ?? null;
}

/**
 * Return true for BOOLEAN and the integer types.
 * @param {DataType} type - DataType value.
 * @returns {boolean}
 */
function isIntegerType(type) {
    return type === DataType.BOOLEAN || isSignedType(type) || isUnsignedType(type);
}

/**
 * Return true for the signed integer types.
 * @param {DataType} type - DataType value.
 * @returns {boolean}
 */
function isSignedType(type) {
    return SIGNED_TYPES.includes(type);
}

/**
 * Return true for the unsigned integer types.
 * @param {DataType} type - DataType value.
 * @returns {boolean}
 */
function isUnsignedType(type) {
    return UNSIGNED_TYPES.includes(type);
}

/**
 * Return true for the floating point types.
 * @param {DataType} type - DataType value.
 * @returns {boolean}
 */
function isFloatType(type) {
    return type === DataType.REAL32 || type === DataType.REAL64;
}

/**
 * Return true for the string types.
 * @param {DataType} type - DataType value.
 * @returns {boolean}
 */
function isStringType(type) {
    return [
        DataType.VISIBLE_STRING,
        DataType.OCTET_STRING,
        DataType.UNICODE_STRING,
    ].includes(type);
}

/**
 * Return true for the object types that hold sub-objects.
 * @param {ObjectType} objectType - ObjectType value.
 * @returns {boolean}
 */
function isContainerType(objectType) {
    return [
        ObjectType.ARRAY,
        ObjectType.RECORD,
        ObjectType.DEFSTRUCT,
    ].includes(objectType);
}

module.exports = {
    ObjectType,
    AccessType,
    DataType,
    ObjectTypeName,
    DataTypeName,
    dataTypeSize,
    isIntegerType,
    isSignedType,
    isUnsignedType,
    isFloatType,
    isStringType,
    isContainerType,
};
