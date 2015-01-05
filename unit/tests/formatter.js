const Unit = imports.unit.lib.gjsunit;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Formatter = Extension.imports.formatter;
const Class = imports.lang.Class;
const Helper = Extension.imports.unit.lib.utest_helpers;
const Decorator = Extension.imports.logDecorator.LogDecorator;
const Logger = Extension.imports.logger;

var suite = new Unit.Suite('Formatter');

const TestReplacementProvider = new Class({
    Name: 'TestReplacementProvider',
    numberOfTasks: 1,
    getNumberOfTasks: function() {
        return this.numberOfTasks;
    }
});

suite.setup = function() {
    let decorator = new Decorator();
    suite.formatter = new Formatter.Formatter();
    decorator.addLoggingToNamespace(suite.formatter);
};

suite.teardown = function() {
    suite.formatter = null;
};

suite.addTest('initialization', function() {
    Unit.assertNull(suite.formatter._format);
    Unit.assertEquals(suite.formatter._leftDelimiter, '%');
    Unit.assertEquals(suite.formatter._rightDelimiter, '');
    Unit.assertEquals(suite.formatter._tokenLength, 1);
    let formatterInit = new Formatter.Formatter('{tasks}');
    Unit.assertEquals(formatterInit._format, '{tasks}');
});

suite.addTest('set delimiters', function() {
    suite.formatter.setLeftDelimiter('{');
    suite.formatter.setRightDelimiter('}');
    Unit.assertEquals(suite.formatter._leftDelimiter, '{');
    Unit.assertEquals(suite.formatter._rightDelimiter, '}');
    suite.formatter.setLeftDelimiter();
    suite.formatter.setRightDelimiter();
    Unit.assertEquals(suite.formatter._leftDelimiter, '%');
    Unit.assertEquals(suite.formatter._rightDelimiter, '');
});

suite.addTest('set token length', function() {
    suite.formatter.setTokenLength(20);
    Unit.assertEquals(suite.formatter._tokenLength, 20);
    suite.formatter.setTokenLength(0);
    Unit.assertEquals(suite.formatter._tokenLength, 0);
});

suite.addTest('set format string', function() {
    suite.formatter.setFormatString('%s %d');
    Unit.assertEquals(suite.formatter._format, '%s %d');
    suite.formatter.setFormatString('{format}');
    Unit.assertEquals(suite.formatter._format, '{format}');
    suite.formatter.setFormatString();
    Unit.assertNull(suite.formatter._format);
});

suite.addTest('get string - no replacements defined', function() {
    suite.formatter.setFormatString('%s %d');
    Helper.assertThrows(function() {
        suite.formatter.getString();
    }, 'UndefinedTokenError');
});

suite.addTest('set replacements', function() {
    Unit.assertTrue(suite.formatter.setReplacement('s', 'string'));
    Unit.assertTrue(suite.formatter.setReplacement('d', 10));
    Unit.assertEquals(suite.formatter._replacements.s, 'string');
    Unit.assertEquals(suite.formatter._replacements.d, 10);
    Unit.assertTrue(suite.formatter.setReplacement());
    Unit.assertEquals(suite.formatter._replacements.s, 'string');
    Unit.assertTrue(suite.formatter.setReplacement('s'));
    Unit.assertUndefined(suite.formatter._replacements.s);
});

suite.addTest('set invalid replacements', function() {
    Unit.assertFalse(suite.formatter.setReplacement('^', 'string'));
    Unit.assertFalse(suite.formatter.setReplacement('d10', 10));
    Unit.assertFalse(suite.formatter.setReplacement('%', 10));
});

suite.addTest('get string - invalid combination of settings', function() {
    suite.formatter.setTokenLength(0);
    suite.formatter.setRightDelimiter('');
    Helper.assertThrows(function() {
        suite.formatter.getString();
    }, 'ConfigurationError');
});

suite.addTest('get string with replacements - printf style replacments', function() {
    suite.formatter.setReplacement('s', 'string');
    suite.formatter.setReplacement('d', 10);
    suite.formatter.setFormatString('%s %d');
    Unit.assertEquals(suite.formatter.getString(), 'string 10');
    suite.formatter.setFormatString('the string is %s and %d is the decimal');
    Unit.assertEquals(suite.formatter.getString(), 'the string is string and 10 is the decimal');
});

suite.addTest('get string with replacements - bracket replacements', function() {
    suite.formatter.setLeftDelimiter('{');
    suite.formatter.setRightDelimiter('}');
    suite.formatter.setTokenLength(0);
    suite.formatter.setFormatString('{somestring} {somenumber} {somestring}');
    suite.formatter.setReplacement('somestring', 'this is a string');
    suite.formatter.setReplacement('somenumber', 43);
    Unit.assertEquals(suite.formatter.getString(), 'this is a string 43 this is a string');
});

suite.addTest('get string with replacements - bracket replacements from function', function() {
    suite.formatter.setLeftDelimiter('{');
    suite.formatter.setRightDelimiter('}');
    suite.formatter.setTokenLength(0);
    suite.formatter.setFormatString('number of tasks: {numberoftasks}');
    let replacer = new TestReplacementProvider();
    suite.formatter.setReplacement('numberoftasks', function() {
        return replacer.getNumberOfTasks();
    });
    replacer.numberOfTasks = 3;
    Unit.assertEquals(suite.formatter.getString(), 'number of tasks: 3');
});
