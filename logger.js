const Lang = imports.lang;
const DEFAULT_LEVEL = 250;

let _logger = null;

function _getLogger() {
    if (_logger === null) {
        _logger = new Logger();
    }
    let levels = _logger.getLevels();
    for (let level in levels) {
        if (levels.hasOwnProperty(level)) {
            let temp = levels[level];
            if (typeof this[temp.name] == 'function') {
                continue;
            }
            this[temp.name] = function(message) {
                _logger['log_' + temp.name](message);
            };
        }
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

function addLevel(name, prefix, weight) {
    _getLogger().addLevel(name, prefix, weight);
}

const Level = new Lang.Class({
    Name: 'Level',
    _init: function(name, prefix, weight) {
        this.name = name;
        this.prefix = prefix;
        this.weight = weight;
    }
});

const Logger = new Lang.Class({
    Name: 'Logger',

    _init: function(prefix, level) {
        if (prefix === undefined) {
            prefix = '';
        }
        if (level === undefined) {
            level = DEFAULT_LEVEL;
        }
        this._prefix = prefix;
        this._level = level;
        this._levels = {};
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

    addLevel: function(name, prefix, weight) {
        this._levels[weight] = new Level(name, prefix, weight);
        this['log_' + name] = Lang.bind(this, function(message) {
            this.log(prefix + ' ' + message, weight);
        });
    },

    getLevels: function() {
        return this._levels;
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
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
