const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Shared = Extension.imports.sharedConstants;

const Logger = Extension.imports.third_party.logger.logger.Logger;

function getDefaultLogger() {
    let logger = new Logger();
    logger.setPrefix('[todo.txt]');
    logger.addLevel('error', '[ERROR  ]', Shared.LOG_ERROR);
    logger.addLevel('warning', '[WARNING]', Shared.LOG_WARNING);
    logger.addLevel('info', '[INFO   ]', Shared.LOG_INFO);
    logger.addLevel('detail', '[DETAIL ]', Shared.LOG_DETAIL);
    logger.addLevel('debug', '[DEBUG  ]', Shared.LOG_DEBUG);
    logger.addLevel('flow', '[FLOW   ]', Shared.LOG_FLOW);
    if (getDefaultLogger.caller.name != 'enable') {
        logger.warning('Using default logger instead of injected one');
    }
    return logger;
}

function isValid(object) {
    if (typeof object == 'undefined') {
        return false;
    }
    if (object === null) {
        return false;
    }
    return true;
}

function isChildValid(object, child) {
    if (!isValid(object)) {
        return false;
    }
    return isValid(object[child]);
}

function getDefaultIfInvalid(object, defaultValue) {
    if (!isValid(object)) {
        return defaultValue;
    }
    return object;
}
/* vi: set expandtab tabstop=4 shiftwidth=4: */
