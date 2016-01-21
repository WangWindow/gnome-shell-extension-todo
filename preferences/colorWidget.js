const GObject = imports.gi.GObject;
const Gdk = imports.gi.Gdk;
const Gtk = imports.gi.Gtk;
const Lang = imports.lang;
const Params = imports.misc.params;

const Extension = imports.misc.extensionUtils.getCurrentExtension();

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

        this.revealer.set_reveal_child(this._isSensitive(params.sensitivity) && this._shouldBeShown());

        this._registerSensitivity(params.sensitivity, Lang.bind(this, function() {
            customColorButton.set_sensitive(this._isSensitive(params.sensitivity));
            this.revealer.set_reveal_child(this._isSensitive(params.sensitivity) && this._shouldBeShown());
        }));

        customColorButton.connect('color-set', Lang.bind(this, function(object) {
            let color = customColorButton.get_rgba().to_string();
            log('Setting ' + setting + ' to ' + color);
            settings.set(setting, color);
        }));

        this._addHelp(customColorButton);

        this.box.add(customColorButton);
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
