const GObject = imports.gi.GObject;
const Gtk = imports.gi.Gtk;
const Lang = imports.lang;
const Params = imports.misc.params;

const Extension = imports.misc.extensionUtils.getCurrentExtension();

const SpinWidget = new GObject.Class({
    Name: 'SpinWidget',
    GTypeName: 'SpinWidget',
    Extends: Extension.imports.preferences.preferenceWidget.PreferenceWidget,

    _init: function(setting, settings) {
        this.parent(setting, settings);
        let params = Params.parse(settings.getExtraParams(setting), {
            range: {
                'min': 1,
                'max': 65535,
                'step': 1
            },
            sensitivity: null
        });

        let adjustment = new Gtk.Adjustment({
            lower: params.range.min,
            upper: params.range.max,
            step_increment: params.range.step
        });

        let spinButton = new Gtk.SpinButton({
            adjustment: adjustment,
            snap_to_ticks: true,
            sensitive: this._isSensitive(params.sensitivity)
        });

        this.revealer.set_reveal_child(this._isSensitive(params.sensitivity) && this._shouldBeShown());

        this._registerSensitivity(params.sensitivity, Lang.bind(this, function() {
            spinButton.sensitive = this._isSensitive(params.sensitivity);
            this.revealer.set_reveal_child(this._isSensitive(params.sensitivity) && this._shouldBeShown());
        }));

        spinButton.set_value(this._settings.get(setting));

        spinButton.connect('value-changed', Lang.bind(this, function(entry) {
            log('changing ' + setting + ' to ' + entry.get_value_as_int());
            this._settings.set(setting, entry.get_value_as_int());
        }));

        this._addHelp(spinButton);
        this.box.add(spinButton);
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
