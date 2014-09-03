const GjsUnit = imports.unit.lib.gjsunit;

function assertThrows(testFunction, expectedError) {
    try {
        testFunction();
    }
    catch (err) {
        if (err.name === expectedError) {
            return err.message;
        }
        GjsUnit.fail('Wrong error thrown, expected ' + expectedError + ', received ' + err.name);
        return err.message;
    }
    GjsUnit.fail('No error thrown, expected ' + expectedError);
    return '';
}

function deleteFile(file) {
    return file['delete'](null);
}

/* vi: set expandtab tabstop=4 shiftwidth=4: */
