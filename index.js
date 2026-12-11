/**
 * @file canopen-eds — browser-compatible CANopen EDS parse/serialize.
 * @author Wilkins White
 * @copyright 2026 Daxbot
 */

/**
 * @typedef {import('./source/types').EdsModel} EdsModel
 * @typedef {import('./source/types').EdsFileInfo} EdsFileInfo
 * @typedef {import('./source/types').EdsDeviceInfo} EdsDeviceInfo
 * @typedef {import('./source/types').EdsDeviceComissioning} EdsDeviceComissioning
 * @typedef {import('./source/types').EdsEntry} EdsEntry
 * @typedef {import('./source/eds').EdsInfo} EdsInfo
 * @typedef {import('./source/eds').ErrorRegisterFlags} ErrorRegisterFlags
 * @typedef {import('./source/eds').PdoData} PdoData
 * @typedef {import('./source/eds').PdoParameter} PdoParameter
 * @typedef {import('./source/pdo').ModelPdo} ModelPdo
 * @typedef {import('./source/pdo').PdoMappingValue} PdoMappingValue
 * @typedef {import('./source/validate').Finding} Finding
 */

const { parseEds }    = require('./source/parse');
const { serializeEds } = require('./source/serialize');
const {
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
} = require('./source/types');
const { validateEds } = require('./source/validate');
const { EdsError, Eds } = require('./source/eds');
const {
    createEmptyEds,
    getCategoryForIndex,
    CATEGORIES,
    createVarEntry,
    createArrayEntry,
    createRecordEntry,
    createSubEntry,
    countRxTxPdo,
} = require('./source/model');
const {
    parseMappingValue,
    buildMappingValue,
    getPdoMappableObjects,
    getTxPdos,
    getRxPdos,
    writePdoToObjects,
    addNewPdo,
    deletePdo,
    getMappingBitUsage,
} = require('./source/pdo');

module.exports = {
    parseEds,
    serializeEds,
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
    validateEds,
    EdsError,
    Eds,
    createEmptyEds,
    getCategoryForIndex,
    CATEGORIES,
    createVarEntry,
    createArrayEntry,
    createRecordEntry,
    createSubEntry,
    countRxTxPdo,
    parseMappingValue,
    buildMappingValue,
    getPdoMappableObjects,
    getTxPdos,
    getRxPdos,
    writePdoToObjects,
    addNewPdo,
    deletePdo,
    getMappingBitUsage,
};
