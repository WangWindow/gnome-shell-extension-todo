const Gtk = imports.gi.Gtk;
const GObject = imports.gi.GObject;
const Lang = imports.lang;
const Params = imports.misc.params;
const Extension = imports.misc.extensionUtils.getCurrentExtension();

const BooleanWidget = new GObject.Class({
    Name: 'BooleanWidget',
    GTypeName: 'BooleanWidget',
    Extends: Extension.imports.preferences.preferenceWidget.PreferenceWidget,

    _init: function(setting, settings) {
        this.parent(setting, settings);

        let params = Params.parse(settings.getExtraParams(setting), {
            sensitivity: null
        });

        let settingsSwitch = new Gtk.Switch({
            active: settings.get(setting),
            sensitive: this._isSensitive(params.sensitivity)
        });

        this.revealer.set_reveal_child(this._isSensitive(params.sensitivity) && this._shouldBeShown());

        this._registerSensitivity(params.sensitivity, Lang.bind(this, function() {
            settingsSwitch.sensitive = this._isSensitive(params.sensitivity);
            this.revealer.set_reveal_child(this._isSensitive(params.sensitivity) && this._shouldBeShown());
        }));

        this._addHelp(settingsSwitch);

        settingsSwitch.connect('notify::active', Lang.bind(this, function(object) {
            log('changing boolean ' + setting + ' to ' + object.active);
            settings.set(setting, object.active);
        }));

        this.box.add(settingsSwitch);
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
