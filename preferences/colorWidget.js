const Gtk = imports.gi.Gtk;
const GObject = imports.gi.GObject;
const Lang = imports.lang;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Gdk = imports.gi.Gdk;
const Shared = Extension.imports.sharedConstants;
const Gettext = imports.gettext.domain('todotxt');
const _ = Gettext.gettext;
const Params = imports.misc.params;

const ColorWidget = new GObject.Class({
    Name: 'ColorWidget',
    GTypeName: 'ColorWidget',
    Extends: Extension.imports.preferences.preferenceWidget.PreferenceWidget,

    _init: function(setting, settings) {
        this.parent(setting, settings);

        let oldColor = new Gdk.RGBA();
        oldColor.parse(settings.get(setting));

        let params = Params.parse(settings.getExtraParams(setting), {
            sensitivity: null
        });

        let customColorButton = new Gtk.ColorButton({
            'sensitive': this._isSensitive(params.sensitivity),
            'rgba': oldColor
        });

        this._registerSensitivity(params.sensitivity, Lang.bind(this, function() {
            customColorButton.set_sensitive(this._isSensitive(params.sensitivity));
        }));

        customColorButton.connect('color-set', Lang.bind(this, function(object) {
            let color = customColorButton.get_rgba().to_string();
            log('Setting ' + setting + ' to ' + color);
            settings.set(setting, color);
        }));

        this._addHelp(customColorButton);

        this.add(customColorButton);
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
