const Unit = imports.third_party.gjsunit.gjsunit;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Logger = Extension.imports.third_party.logger.logger;
const Constants = Extension.imports.sharedConstants;

var suite = new Unit.Suite('Logger');

suite.setup = function() {
    suite.testLogger = new Logger.Logger();
    suite.testLogger.addLevel('error', '[ERROR ]', Constants.LOG_ERROR);
    suite.testLogger.addLevel('info', '[INFO  ]', Constants.LOG_INFO);
    suite.testLogger.addLevel('detail', '[DETAIL]', Constants.LOG_DETAIL);
    suite.testLogger.addLevel('debug', '[DEBUG ]', Constants.LOG_DEBUG);
    suite.testLogger.addLevel('flow', '[FLOW  ]', Constants.LOG_FLOW);
    suite.nbOfLogCalls = 0;
    suite.passedMessage = '';
    let _suite = suite;
    let testLogFunction = function(message) {
        _suite.nbOfLogCalls++;
        _suite.passedMessage = message;
    };
    suite.testLogger._log = testLogFunction;
};

suite.teardown = function() {
    suite.testLogger = null;
};

suite.addTest('initialization', function() {
    Unit.assertEquals(suite.testLogger._level, Constants.LOG_ERROR);
    Unit.assertEquals(suite.testLogger._prefix, '');
});

suite.addTest('set prefix', function() {
    suite.testLogger.setPrefix('prefix');
    Unit.assertEquals(suite.testLogger._prefix, 'prefix');
});

suite.addTest('set level', function() {
    suite.testLogger.setLevel(Constants.LOG_DEBUG);
    Unit.assertEquals(suite.testLogger._level, Constants.LOG_DEBUG);
});

suite.addTest('log levels', function() {
    suite.testLogger.setPrefix('[test]');

    // Level Error
    suite.testLogger.log('TestMessage', Constants.LOG_ERROR);
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage2', Constants.LOG_INFO);
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage3', Constants.LOG_DETAIL);
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage4', Constants.LOG_DEBUG);
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage5', Constants.LOG_FLOW);
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage\r\n', suite.passedMessage);

    // Level info
    suite.nbOfLogCalls = 0;
    suite.passedMessage = '';
    suite.testLogger.setLevel(Constants.LOG_INFO);
    suite.testLogger.log('TestMessage', Constants.LOG_ERROR);
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage2', Constants.LOG_INFO);
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage3', Constants.LOG_DETAIL);
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage4', Constants.LOG_DEBUG);
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage5', Constants.LOG_FLOW);
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage2\r\n', suite.passedMessage);

    // Level detail
    suite.nbOfLogCalls = 0;
    suite.passedMessage = '';
    suite.testLogger.setLevel(Constants.LOG_DETAIL);
    suite.testLogger.log('TestMessage', Constants.LOG_ERROR);
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage2', Constants.LOG_INFO);
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage3', Constants.LOG_DETAIL);
    Unit.assertEquals(3, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage3\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage4', Constants.LOG_DEBUG);
    Unit.assertEquals(3, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage3\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage5', Constants.LOG_FLOW);
    Unit.assertEquals(3, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage3\r\n', suite.passedMessage);

    // Level debug
    suite.nbOfLogCalls = 0;
    suite.passedMessage = '';
    suite.testLogger.setLevel(Constants.LOG_DEBUG);
    suite.testLogger.log('TestMessage', Constants.LOG_ERROR);
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage2', Constants.LOG_INFO);
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage3', Constants.LOG_DETAIL);
    Unit.assertEquals(3, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage3\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage4', Constants.LOG_DEBUG);
    Unit.assertEquals(4, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage4\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage5', Constants.LOG_FLOW);
    Unit.assertEquals(4, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage4\r\n', suite.passedMessage);


    // Level flow
    suite.nbOfLogCalls = 0;
    suite.passedMessage = '';
    suite.testLogger.setLevel(Constants.LOG_FLOW);
    suite.testLogger.log('TestMessage', Constants.LOG_ERROR);
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage2', Constants.LOG_INFO);
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage3', Constants.LOG_DETAIL);
    Unit.assertEquals(3, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage3\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage4', Constants.LOG_DEBUG);
    Unit.assertEquals(4, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage4\r\n', suite.passedMessage);
    suite.testLogger.log('TestMessage5', Constants.LOG_FLOW);
    Unit.assertEquals(5, suite.nbOfLogCalls);
    Unit.assertEquals('[test] TestMessage5\r\n', suite.passedMessage);


});

suite.addTest('dedicated logging functions', function() {
    suite.testLogger.setPrefix('[test]');

    // Level Error
    suite.testLogger.error('TestMessage');
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [ERROR ] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.info('TestMessage2');
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [ERROR ] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.detail('TestMessage3');
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [ERROR ] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.debug('TestMessage4');
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [ERROR ] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.flow('TestMessage5');
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [ERROR ] TestMessage\r\n', suite.passedMessage);

    // Level info
    suite.nbOfLogCalls = 0;
    suite.passedMessage = '';
    suite.testLogger.setLevel(Constants.LOG_INFO);
    suite.testLogger.error('TestMessage');
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [ERROR ] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.info('TestMessage2');
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [INFO  ] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.detail('TestMessage3');
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [INFO  ] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.debug('TestMessage4');
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [INFO  ] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.flow('TestMessage5');
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [INFO  ] TestMessage2\r\n', suite.passedMessage);

    // Level detail
    suite.nbOfLogCalls = 0;
    suite.passedMessage = '';
    suite.testLogger.setLevel(Constants.LOG_DETAIL);
    suite.testLogger.error('TestMessage');
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [ERROR ] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.info('TestMessage2');
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [INFO  ] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.detail('TestMessage3');
    Unit.assertEquals(3, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [DETAIL] TestMessage3\r\n', suite.passedMessage);
    suite.testLogger.debug('TestMessage4');
    Unit.assertEquals(3, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [DETAIL] TestMessage3\r\n', suite.passedMessage);
    suite.testLogger.flow('TestMessage5');
    Unit.assertEquals(3, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [DETAIL] TestMessage3\r\n', suite.passedMessage);

    // Level debug
    suite.nbOfLogCalls = 0;
    suite.passedMessage = '';
    suite.testLogger.setLevel(Constants.LOG_DEBUG);
    suite.testLogger.error('TestMessage');
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [ERROR ] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.info('TestMessage2');
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [INFO  ] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.detail('TestMessage3');
    Unit.assertEquals(3, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [DETAIL] TestMessage3\r\n', suite.passedMessage);
    suite.testLogger.debug('TestMessage4');
    Unit.assertEquals(4, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [DEBUG ] TestMessage4\r\n', suite.passedMessage);
    suite.testLogger.flow('TestMessage5');
    Unit.assertEquals(4, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [DEBUG ] TestMessage4\r\n', suite.passedMessage);

    // Level flow
    suite.nbOfLogCalls = 0;
    suite.passedMessage = '';
    suite.testLogger.setLevel(Constants.LOG_FLOW);
    suite.testLogger.error('TestMessage');
    Unit.assertEquals(1, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [ERROR ] TestMessage\r\n', suite.passedMessage);
    suite.testLogger.info('TestMessage2');
    Unit.assertEquals(2, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [INFO  ] TestMessage2\r\n', suite.passedMessage);
    suite.testLogger.detail('TestMessage3');
    Unit.assertEquals(3, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [DETAIL] TestMessage3\r\n', suite.passedMessage);
    suite.testLogger.debug('TestMessage4');
    Unit.assertEquals(4, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [DEBUG ] TestMessage4\r\n', suite.passedMessage);
    suite.testLogger.flow('TestMessage5');
    Unit.assertEquals(5, suite.nbOfLogCalls);
    Unit.assertEquals('[test] [FLOW  ] TestMessage5\r\n', suite.passedMessage);
});
