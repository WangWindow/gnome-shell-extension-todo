const Unit = imports.third_party.gjsunit.gjsunit;
const FileUtils = imports.unit.lib.fileUtils;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Settings = Extension.imports.settings.Settings;
const Helper = Extension.imports.unit.lib.utest_helpers;
const JsTextFile = Extension.imports.jsTextFile;
const Gio = imports.gi.Gio;
const GLib = imports.gi.GLib;

var suite = new Unit.Suite('Settings - error cases');

suite.addTest('init with non-existing path', function() {
    let message = Helper.assertThrows(function() {
        let params = {
            settingsFile: '/bla/this/bla/path/bla/does/bla/not/bla/exist/bla/bla'
        };
        new Settings(params);
    }, 'IoError');
    Unit.assertEquals(
        'JsTextFile: trying to load non-existing file /bla/this/bla/path/bla/does/bla/not/bla/exist/bla/bla',
        message);
});

suite.addTest('init with invalid json file', function() {
    let invalidSettingsJSON = Helper.makeTemporaryFile('[{foo:bar},{"foo":"bar"}]');
    let message = Helper.assertThrows(function() {
        let params = {
            settingsFile: invalidSettingsJSON.get_path()
        };
        new Settings(params);
    }, 'JsonError');
    Unit.assertEquals(invalidSettingsJSON.get_path() + ' is not a valid JSON file', message);
    FileUtils.deleteGFile(invalidSettingsJSON);
});

var validSuite = new Unit.Suite('Settings - valid cases');

validSuite.setup = function() {
    validSuite._settingsJSON = Helper.makeTemporaryFile(
        '{"angua":{"type":"boolean"},' +
        '"carrot":{"type":"string"},' +
        '"nobby":{"type":"path"},' +
        '"cheery":{"type":"integer"},' +
        '"detritus":{"type":"dictionary","signature":"a{s(bsbb)}"},' +
        '"dorfl":{"type":"dictionary","signature":"a{s(bsbb)}","value_object":"markup.Markup"},' +
        '"plinge":{"type":"boolean"},' +
        '"walter":{"type":"integer","default_value":42},' +
        '"mazda":{"type":"shortcut","default_value":"[<Super>f]"}}');
    [validSuite.tempDir, validSuite.settingsFile] = Helper.makeFileInTemporaryDir(
        'org.gnome.shell.extensions.TodoTxt.unit.gschema.xml', 'schemas',
        '<?xml version="1.0" encoding="UTF-8"?>' +
        '<schemalist>' +
        '<schema path="/org/gnome/shell/extensions/TodoTxt/unit/"' +
        ' id="org.gnome.shell.extensions.TodoTxt.unit">' +
        '<key name="angua" type="b">' +
        '<default>false</default>' +
        '<summary>Werewolf</summary>' +
        '<description/>' +
        '</key>' +
        '<key name="carrot" type="s">' +
        '<default>"dwarf"</default>' +
        '<summary>Dwarf</summary>' +
        '<description/>' +
        '</key>' +
        '<key name="nobby" type="s">' +
        '<default>"~/undefined/creature.txt"</default>' +
        '<summary>Undefined path</summary>' +
        '<description/>' +
        '</key>' +
        '<key name="cheery" type="i">' +
        '<default>1</default>' +
        '<summary>Littlebottom</summary>' +
        '<description/>' +
        '</key>' +
        '<key name="detritus" type="a{s(bsbb)}">' +
        '<default>' +
        '{' +
        '"rock":(false, "hard", true, false),' +
        '"pebble":(true, "small", false, true)' +
        '}' +
        '</default>' +
        '<summary>Hard Rock</summary>' +
        '<description/>' +
        '</key>' +
        '<key name="dorfl" type="a{s(bsbb)}">' +
        '<default>' +
        '{' +
        '"golem":(true, "rgb(12,12,12)", true, false),' +
        '"feet":(false, "rgb(65,14,0)", true, false)' +
        '}' +
        '</default>' +
        '<summary>Clay</summary>' +
        '<description/>' +
        '</key>' +
        '<key name="mazda" type="as">' +
        '<default><![CDATA[["<Super>f"]]]></default>' +
        '<summary>Fingers</summary>' +
        '<description/>' +
        '</key>' +
        '</schema>' +
        '</schemalist>');
    GLib.spawn_command_line_sync('glib-compile-schemas ' + GLib.build_filenamev([validSuite.tempDir, 'schemas']));
    let parameters = {
        settingsFile: validSuite._settingsJSON.get_path(),
        schema: 'org.gnome.shell.extensions.TodoTxt.unit',
        schemaDir: GLib.build_filenamev([validSuite.tempDir, 'schemas'])
    };
    validSuite.settings = new Settings(parameters);
};

validSuite.teardown = function() {
    for (var key in validSuite.settings.getGioSettings().list_keys()) {
        if (validSuite.settings.getGioSettings().list_keys().hasOwnProperty(key)) {
            validSuite.settings.getGioSettings().reset(validSuite.settings.getGioSettings().list_keys()[key]);
        }
    }
    FileUtils.deleteGFile(validSuite._settingsJSON);
    FileUtils.recursivelyDeleteDir(Gio.File.new_for_path(validSuite.tempDir), true);
    validSuite.settings = null;
};

validSuite.addTest('init', function() {
    Unit.assertEquals('boolean', validSuite.settings._loadedSettings.angua.type);
    Unit.assertEquals('string', validSuite.settings._loadedSettings.carrot.type);
    Unit.assertEquals('path', validSuite.settings._loadedSettings.nobby.type);
    Unit.assertEquals('integer', validSuite.settings._loadedSettings.cheery.type);
    Unit.assertEquals('dictionary', validSuite.settings._loadedSettings.detritus.type);
    Unit.assertEquals('a{s(bsbb)}', validSuite.settings._loadedSettings.detritus.signature);
    Unit.assertEquals('dictionary', validSuite.settings._loadedSettings.dorfl.type);
    Unit.assertEquals('a{s(bsbb)}', validSuite.settings._loadedSettings.dorfl.signature);
    Unit.assertEquals('boolean', validSuite.settings._loadedSettings.plinge.type);
    Unit.assertEquals('integer', validSuite.settings._loadedSettings.walter.type);
    Unit.assertEquals('shortcut', validSuite.settings._loadedSettings.mazda.type);
});

validSuite.addTest('getType', function() {
    Unit.assertEquals('boolean', validSuite.settings.getType('angua'));
    Unit.assertEquals('string', validSuite.settings.getType('carrot'));
    Unit.assertEquals('path', validSuite.settings.getType('nobby'));
    Unit.assertEquals('integer', validSuite.settings.getType('cheery'));
    Unit.assertEquals('dictionary', validSuite.settings.getType('detritus'));
    Unit.assertEquals('dictionary', validSuite.settings.getType('dorfl'));
    Unit.assertEquals('boolean', validSuite.settings.getType('plinge'));
    Unit.assertEquals('integer', validSuite.settings.getType('walter'));
    Unit.assertEquals('shortcut', validSuite.settings.getType('mazda'));
    Unit.assertNull(validSuite.settings.getType('vimes'));
});

validSuite.addTest('exists', function() {
    Unit.assertTrue(validSuite.settings.exists('angua'));
    Unit.assertTrue(validSuite.settings.exists('carrot'));
    Unit.assertTrue(validSuite.settings.exists('nobby'));
    Unit.assertTrue(validSuite.settings.exists('cheery'));
    Unit.assertTrue(validSuite.settings.exists('detritus'));
    Unit.assertTrue(validSuite.settings.exists('dorfl'));
    Unit.assertTrue(validSuite.settings.exists('plinge'));
    Unit.assertTrue(validSuite.settings.exists('walter'));
    Unit.assertTrue(validSuite.settings.exists('mazda'));
    Unit.assertFalse(validSuite.settings.exists('vimes'));
});

validSuite.addTest('get boolean', function() {
    Unit.assertFalse(validSuite.settings.get('angua'));
});

validSuite.addTest('set boolean', function() {
    validSuite.settings.set('angua', true);
    Unit.assertTrue(validSuite.settings.get('angua'));
});

validSuite.addTest('get string', function() {
    Unit.assertEquals('dwarf', validSuite.settings.get('carrot'));
});

validSuite.addTest('set string', function() {
    validSuite.settings.set('carrot', 'huge dwarf');
    Unit.assertEquals('huge dwarf', validSuite.settings.get('carrot'));
});

validSuite.addTest('set string with wrong type', function() {
    let message = Helper.assertThrows(function() {
        validSuite.settings.set('carrot', true);
    }, 'SettingsTypeError');
    Unit.assertEquals('Expected value of type string, but got boolean while setting carrot', message);
    Unit.assertEquals('dwarf', validSuite.settings.get('carrot'));
});

validSuite.addTest('get path', function() {
    Unit.assertEquals(GLib.get_home_dir() + '/undefined/creature.txt', validSuite.settings.get('nobby'));
});

validSuite.addTest('set path', function() {
    validSuite.settings.set('nobby', GLib.get_home_dir() + '/front/desk.txt');
    Unit.assertEquals(GLib.get_home_dir() + '/front/desk.txt', validSuite.settings.get('nobby'));
});

validSuite.addTest('set path with wrong type', function() {
    let message = Helper.assertThrows(function() {
        validSuite.settings.set('nobby', true);
    }, 'SettingsTypeError');
    Unit.assertEquals('Expected value of type string, but got boolean while setting nobby', message);
    Unit.assertEquals(GLib.get_home_dir() + '/undefined/creature.txt', validSuite.settings.get('nobby'));
});

validSuite.addTest('get integer', function() {
    Unit.assertEquals(1, validSuite.settings.get('cheery'));
});

validSuite.addTest('set integer', function() {
    validSuite.settings.set('cheery', 2);
    Unit.assertEquals(2, validSuite.settings.get('cheery'));
});

validSuite.addTest('set integer with wrong type', function() {
    let message = Helper.assertThrows(function() {
        validSuite.settings.set('cheery', 'one');
    }, 'SettingsTypeError');
    Unit.assertEquals('Expected value of type integer, but got string while setting cheery', message);
    Unit.assertEquals(1, validSuite.settings.get('cheery'));
});


validSuite.addTest('get dictionary', function() {
    Unit.assertFalse(validSuite.settings.get('detritus').rock[0]);
    Unit.assertEquals('hard', validSuite.settings.get('detritus').rock[1]);
    Unit.assertTrue(validSuite.settings.get('detritus').rock[2]);
    Unit.assertFalse(validSuite.settings.get('detritus').rock[3]);
    Unit.assertTrue(validSuite.settings.get('detritus').pebble[0]);
    Unit.assertEquals('small', validSuite.settings.get('detritus').pebble[1]);
    Unit.assertFalse(validSuite.settings.get('detritus').pebble[2]);
    Unit.assertTrue(validSuite.settings.get('detritus').pebble[3]);
});

validSuite.addTest('set dictionary', function() {
    let dict = {};
    dict.rock = [true, 'soft', false, true];
    dict.pebble = [false, 'large', true, false];
    validSuite.settings.set('detritus', dict);
    Unit.assertTrue(validSuite.settings.get('detritus').rock[0]);
    Unit.assertEquals('soft', validSuite.settings.get('detritus').rock[1]);
    Unit.assertFalse(validSuite.settings.get('detritus').rock[2]);
    Unit.assertTrue(validSuite.settings.get('detritus').rock[3]);
    Unit.assertFalse(validSuite.settings.get('detritus').pebble[0]);
    Unit.assertEquals('large', validSuite.settings.get('detritus').pebble[1]);
    Unit.assertTrue(validSuite.settings.get('detritus').pebble[2]);
    Unit.assertFalse(validSuite.settings.get('detritus').pebble[3]);
});

validSuite.addTest('get non-existing', function() {
    Unit.assertNull(validSuite.settings.get('vimes'));
});

validSuite.addTest('get dictionary with value object', function() {
    let dorfl = validSuite.settings.get('dorfl');
    Unit.assertTrue(dorfl.golem.changeColor);
    Unit.assertTrue(dorfl.golem.bold);
    Unit.assertFalse(dorfl.golem.italic);
    Unit.assertEquals('rgb(12,12,12)', dorfl.golem.color.to_string());

    Unit.assertFalse(dorfl.feet.changeColor);
    Unit.assertTrue(dorfl.feet.bold);
    Unit.assertFalse(dorfl.feet.italic);
    Unit.assertEquals('rgb(65,14,0)', dorfl.feet.color.to_string());
});

validSuite.addTest('get shortcut', function() {
    Unit.assertEquals('<Super>f', validSuite.settings.get('mazda'));
});

validSuite.addTest('set shortcut', function() {
    validSuite.settings.set('mazda', '<Super>t');
    Unit.assertEquals('<Super>t', validSuite.settings.get('mazda'));
});

validSuite.addTest('get element existing in json, but not in schema, without default in json', function() {
    Unit.assertFalse(validSuite.settings.get('plinge'));
});

validSuite.addTest('get element existing in json, but not in schema, with default in json', function() {
    Unit.assertEquals(42, validSuite.settings.get('walter'));
});

validSuite.addTest('register for changes', function() {
    let dummyCalls = 0;
    let dummyCalls2 = 0;
    let dummyCallback = function() {
        dummyCalls++;
    };
    let dummyCallback2 = function() {
        dummyCalls2++;
    };
    validSuite.settings.registerForChange('angua', dummyCallback);
    validSuite.settings.set('angua', false);
    Unit.assertEquals(1, dummyCalls);
    validSuite.settings.set('angua', false);
    validSuite.settings.registerForChange('angua', dummyCallback2);
    Unit.assertEquals(2, dummyCalls);
    Unit.assertEquals(0, dummyCalls2);
    validSuite.settings.set('angua', true);
    Unit.assertEquals(3, dummyCalls);
    Unit.assertEquals(1, dummyCalls2);
});

validSuite.addTest('unregister callbacks', function() {
    let dummyCalls = 0;
    let dummyCalls2 = 0;
    let dummyCallback = function() {
        dummyCalls++;
    };
    let dummyCallback2 = function() {
        dummyCalls2++;
    };
    validSuite.settings.registerForChange('angua', dummyCallback);
    validSuite.settings.registerForChange('angua', dummyCallback2);
    validSuite.settings.set('angua', false);
    Unit.assertEquals(1, dummyCalls);
    Unit.assertEquals(1, dummyCalls2);
    validSuite.settings.unregisterCallbacks();
    validSuite.settings.set('angua', false);
    Unit.assertEquals(1, dummyCalls);
    Unit.assertEquals(1, dummyCalls2);
    validSuite.settings.registerForChange('angua', dummyCallback);
    validSuite.settings.registerForChange('angua', dummyCallback2);
    validSuite.settings.set('angua', false);
    Unit.assertEquals(2, dummyCalls);
    Unit.assertEquals(2, dummyCalls2);
    validSuite.settings.unregisterCallbacks();
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
