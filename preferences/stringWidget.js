const GObject = imports.gi.GObject;
const Gtk = imports.gi.Gtk;
const Lang = imports.lang;
const Params = imports.misc.params;

const Extension = imports.misc.extensionUtils.getCurrentExtension();

const StringWidget = new GObject.Class({
    Name: 'StringWidget',
    GTypeName: 'StringWidget',
    Extends: Extension.imports.preferences.preferenceWidget.PreferenceWidget,

    _init: function(setting, settings) {
        this.parent(setting, settings);

        let params = Params.parse(settings.getExtraParams(setting), {
            sensitivity: null
        });

        let textFieldValue = new Gtk.Entry({
            editable: this._isSensitive(params.sensitivity),
            hexpand: true
        });
        this.revealer.set_reveal_child(this._isSensitive(params.sensitivity) && this._shouldBeShown());

        this._registerSensitivity(params.sensitivity, Lang.bind(this, function() {
            textFieldValue.editable = this._isSensitive(params.sensitivity);
            this.revealer.set_reveal_child(this._isSensitive(params.sensitivity) && this._shouldBeShown());
        }));

        textFieldValue.set_text(this._settings.get(setting));
        textFieldValue.connect('focus-out-event', Lang.bind(this, function(object) {
            log('Setting ' + setting + ' to ' + textFieldValue.get_text());
            this._settings.set(setting, textFieldValue.get_text());
        }));
        textFieldValue.connect('activate', Lang.bind(this, function(object) {
            log('Setting ' + setting + ' to ' + textFieldValue.get_text());
            this._settings.set(setting, textFieldValue.get_text());
        }));
        this._addHelp(textFieldValue);
        this.box.add(textFieldValue);
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
