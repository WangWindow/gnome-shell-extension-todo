const Gtk = imports.gi.Gtk;
const GObject = imports.gi.GObject;
const Lang = imports.lang;
const Gettext = imports.gettext.domain('todotxt');
const _ = Gettext.gettext;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Params = imports.misc.params;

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
            }
        });

        let adjustment = new Gtk.Adjustment({
            lower: params.range.min,
            upper: params.range.max,
            step_increment: params.range.step
        });

        let spinButton = new Gtk.SpinButton({
            adjustment: adjustment,
            snap_to_ticks: true
        });

        spinButton.set_value(this._settings.get(setting));

        let _this = this;
        spinButton.connect('value-changed', function(entry) {
            log('changing ' + setting + ' to ' + entry.get_value_as_int());
            _this._settings.set(setting, entry.get_value_as_int());
        });

        this._addHelp(spinButton);
        this.add(spinButton);
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
