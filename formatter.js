const Class = imports.lang.Class;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Errors = Extension.imports.errors;
const Logger = Extension.imports.logger;

const DEFAULT_LEFT_DELIMITER = '%';
const DEFAULT_RIGHT_DELIMITER = '';
const DEFAULT_TOKEN_LENGTH = 1;

const Formatter = new Class({
    Name: 'Formatter',
    _format: null,
    _leftDelimiter: DEFAULT_LEFT_DELIMITER,
    _rightDelimiter: DEFAULT_RIGHT_DELIMITER,
    _replacements: {},
    _tokenLength: DEFAULT_TOKEN_LENGTH,

    _init: function(format) {
        this.setFormatString(format);
    },

    setLeftDelimiter: function(left) {
        if (typeof left == 'undefined') {
            this._leftDelimiter = DEFAULT_LEFT_DELIMITER;
            return;
        }
        this._leftDelimiter = left;
    },

    setRightDelimiter: function(right) {
        if (typeof right == 'undefined') {
            this._rightDelimiter = DEFAULT_RIGHT_DELIMITER;
            return;
        }
        this._rightDelimiter = right;
    },

    setFormatString: function(string) {
        if (typeof string != 'undefined') {
            this._format = string;
            return;
        }
        this._format = null;
    },

    getString: function() {
        if (this._rightDelimiter.length === 0 && this._tokenLength === 0) {
            throw new Errors.ConfigurationError('No end delimiter and no token length specified!');
        }
        let iteratorPattern = '{' + this._tokenLength + '}';
        if (this._tokenLength === 0) {
            iteratorPattern = '*';
        }
        let tokenPattern = new RegExp(this._leftDelimiter + '([A-Za-z]' + iteratorPattern + ')' + this._rightDelimiter,
            'g');
        let match = tokenPattern.exec(this._format);
        let resultString = this._format;
        while ((match !== null) && (typeof match != 'undefined')) {
            let token = match[1];
            if (typeof this._replacements[token] == 'undefined') {
                throw new Errors.UndefinedTokenError('No replacement defined for token ' + token);
            }
            let replaceRegex = new RegExp(match[0], 'g');
            resultString = resultString.replace(replaceRegex, this._replacements[token]);
            match = tokenPattern.exec(this._format);
        }
        return resultString;
    },

    setReplacement: function(token, replacement) {
        if (typeof token == 'undefined') {
            return true;
        }
        if (/^[A-Za-z]*$/.test(token) === false) {
            return false;
        }
        if (typeof replacement == 'undefined' || replacement === null) {
            delete this._replacements[token];
            return true;
        }
        this._replacements[token] = replacement;
        return true;
    },

    setTokenLength: function(length) {
        this._tokenLength = length;
    }

});
/* vi: set expandtab tabstop=4 shiftwidth=4: */
