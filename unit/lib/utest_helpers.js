const Gio = imports.gi.Gio;

const Unit = imports.third_party.gjsunit.gjsunit;

function assertThrows(testFunction, expectedError) {
    try {
        testFunction();
    }
    catch (err) {
        if (err.name === expectedError) {
            return err.message;
        }
        Unit.fail('Wrong error thrown, expected ' + expectedError + ', received ' + err.name + ': ' + err.message);
        return err.message;
    }
    Unit.fail('No error thrown, expected ' + expectedError);
    return '';
}

function deleteFile(file) {
    return file['delete'](null);
}

function makeTemporaryFile(contents) {
    let [file, stream] = Gio.File.new_tmp('XXXXXX.todo.txt_utest.txt');
    stream.output_stream.write(contents, null);
    stream.close(null);
    return file;
}

function assertArrayEquals(array1, array2) {
    if (array1.length != array2.length) {
        GjsUnit.fail('Arrays are not of equal length: ' + array1 + ' is not ' + array2);
        return;
    }
    for (let i in array1) {
        if (array2.indexOf(array1[i]) == -1) {
            GjsUnit.fail('Arrays don\'t contain same elements: ' + array1 + ' is not ' + array2);
        }
    }
}

/* vi: set expandtab tabstop=4 shiftwidth=4: */
