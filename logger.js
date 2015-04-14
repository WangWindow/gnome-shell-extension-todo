const Lang = imports.lang;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Constants = Extension.imports.sharedConstants;

let _logger = null;

function _getLogger() {
    if (_logger === null) {
        _logger = new Logger();
    }
    return _logger;
}

function _deleteLogger() {
    _logger = null;
}

function setLevel(level) {
    _getLogger().setLevel(level);
}

function setPrefix(prefix) {
    _getLogger().setPrefix(prefix);
}

function flow(message) {
    _getLogger().log_flow(message);
}

function debug(message) {
    _getLogger().log_debug(message);
}

function detail(message) {
    _getLogger().log_detail(message);
}

function info(message) {
    _getLogger().log_info(message);
}

function error(message) {
    _getLogger().log_error(message);
}

const Logger = new Lang.Class({
    Name: 'Logger',

    _init: function(prefix, level) {
        if (prefix === undefined) {
            prefix = '';
        }
        if (level === undefined) {
            level = Constants.LOG_ERROR;
        }
        this._prefix = prefix;
        this._level = level;
    },

    setPrefix: function(prefix) {
        this._prefix = prefix;
    },

    setLevel: function(level) {
        this._level = level;
    },

    log: function(message, level) {
        if (level >= this._level) {
            this._log(this._prefix + ' ' + message + '\r\n');
        }
    },

    _log: function(message) {
        if (typeof log === 'function') {
            log(message);
            return;
        }
        if (typeof global.log === 'function') {
            global.log(message);
            return;
        }
    },

    log_flow: function(message) {
        this.log('[FLOW  ] ' + message, Constants.LOG_FLOW);
    },

    log_debug: function(message) {
        this.log('[DEBUG ] ' + message, Constants.LOG_DEBUG);
    },

    log_detail: function(message) {
        this.log('[DETAIL] ' + message, Constants.LOG_DETAIL);
    },

    log_info: function(message) {
        this.log('[INFO  ] ' + message, Constants.LOG_INFO);
    },

    log_error: function(message) {
        this.log('[ERROR ] ' + message, Constants.LOG_ERROR);
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
