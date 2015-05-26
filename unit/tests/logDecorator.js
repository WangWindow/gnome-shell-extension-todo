const Unit = imports.third_party.gjsunit.gjsunit;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Decorator = Extension.imports.logDecorator.LogDecorator;
const Logger = Extension.imports.logger;
const Class = imports.lang.Class;

var suite = new Unit.Suite('LogDecorator');

suite.setup = function() {
    const TestClass = new Class({
        Name: 'TestClass',

        noParamFunction: function() {
            return false;
        },
        oneParamFunction: function(param1) {
            if (typeof param1 == 'string') {
                return param1 + param1;
            }
            if (typeof param1 == 'number') {
                return 3 * param1;
            }
            return null;
        },
        twoParamFunction: function(param1, param2) {
            if (param1 === param2) {
                return true;
            }
            return false;
        },

        varArgsFunction: function() {
            if (arguments.length === 0) {
                return this.noParamFunction.apply(this, []);
            }
            if (arguments.length === 1) {
                return this.oneParamFunction.apply(this, arguments);
            }
            if (arguments.length === 2) {
                return this.twoParamFunction.apply(this, arguments);
            }
            return null;
        }
    });
    suite.testObject = new TestClass();
    suite.decorator = new Decorator();

    suite.loggedText = '';

    suite.testLogFunction = function(logText) {
        suite.loggedText += logText;
    };
    suite.decorator.setLogger(suite.testLogFunction);
    suite.decorator.addLoggingToNamespace(suite.testObject);
};

suite.addTest('no parameter function', function() {
    Unit.assertFalse(suite.testObject.noParamFunction());
    Unit.assertEquals('noParamFunction();', suite.loggedText);
});

suite.addTest('one parameter function', function() {
    Unit.assertEquals('myParammyParam', suite.testObject.oneParamFunction('myParam'));
    Unit.assertEquals('oneParamFunction(myParam);', suite.loggedText);

    suite.loggedText = '';
    Unit.assertEquals(6, suite.testObject.oneParamFunction(2));
    Unit.assertEquals('oneParamFunction(2);', suite.loggedText);

    suite.loggedText = '';
    Unit.assertNull(suite.testObject.oneParamFunction(undefined));
    Unit.assertEquals('oneParamFunction(undefined);', suite.loggedText);
});

suite.addTest('two parameter function', function() {
    Unit.assertFalse(suite.testObject.twoParamFunction('myParam1', 'myParam2'));
    Unit.assertEquals('twoParamFunction(myParam1, myParam2);', suite.loggedText);

    suite.loggedText = '';
    Unit.assertTrue(suite.testObject.twoParamFunction(false, false));
    Unit.assertEquals('twoParamFunction(false, false);', suite.loggedText);
});

suite.addTest('variable arguments function with recursion', function() {
    Unit.assertFalse(suite.testObject.varArgsFunction());
    Unit.assertEquals('varArgsFunction();noParamFunction();', suite.loggedText);

    suite.loggedText = '';
    Unit.assertEquals('foofoo', suite.testObject.varArgsFunction('foo'));
    Unit.assertEquals('varArgsFunction(foo);oneParamFunction(foo);', suite.loggedText);

    suite.loggedText = '';
    Unit.assertEquals(9, suite.testObject.varArgsFunction(3));
    Unit.assertEquals('varArgsFunction(3);oneParamFunction(3);', suite.loggedText);

    suite.loggedText = '';
    Unit.assertFalse(suite.testObject.varArgsFunction('myParam1', 'myParam2'));
    Unit.assertEquals('varArgsFunction(myParam1, myParam2);twoParamFunction(myParam1, myParam2);', suite.loggedText);

    suite.loggedText = '';
    Unit.assertTrue(suite.testObject.varArgsFunction(true, true));
    Unit.assertEquals('varArgsFunction(true, true);twoParamFunction(true, true);', suite.loggedText);
});

suite.addTest('change logger', function() {
    Unit.assertFalse(suite.testObject.varArgsFunction());
    Unit.assertEquals('varArgsFunction();noParamFunction();', suite.loggedText);

    suite.loggedText = '';
    let localLoggedText = '';
    suite.decorator.setLogger(function(text) {
        localLoggedText += text;
    });
    Unit.assertFalse(suite.testObject.varArgsFunction());
    Unit.assertEquals('varArgsFunction();noParamFunction();', localLoggedText);
    Unit.assertEquals('', suite.loggedText);
});
