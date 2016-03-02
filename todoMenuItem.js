const Clutter = imports.gi.Clutter;
const Ellipsize = imports.gi.Pango.EllipsizeMode;
const Gdk = imports.gi.Gdk;
const Lang = imports.lang;
const PopupMenu = imports.ui.popupMenu;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Shared = Extension.imports.sharedConstants;
const UrlHighlighter = Extension.imports.urlHighlighter;

const TodoMenuItem = new Lang.Class({
    Name: 'TodoMenuItem',
    Extends: PopupMenu.PopupBaseMenuItem,
    labelExpanded: false,
    ellipsizeMode: Shared.TASK_ELLIPSIZE_MIDDLE,
    maxWidth: undefined,

    _RGBAColorToHex: function(rgbaColor) {
        return (0 + (Math.round(rgbaColor * 255)).toString(16)).slice(-2);
    },

    _RGBAStringtoHexString: function(rgbaColorSting) {
        let rgbaColor = new Gdk.RGBA();
        rgbaColor.parse(rgbaColorSting);
        return '#' + this._RGBAColorToHex(rgbaColor.red) + '' +
            this._RGBAColorToHex(rgbaColor.green) + '' +
            this._RGBAColorToHex(rgbaColor.blue);
    },

    expandLabel: function() {
        if (!this.labelExpanded) {
            let singleLineWidth = this.label.clutter_text.get_preferred_width(-1)[1];
            let singleLineHeight = this.label.clutter_text.get_preferred_height(-1)[1];
            let numberOfLinesNeeded = Math.round((singleLineWidth / this.maxWidth) + 1);

            this.label.clutter_text.set_ellipsize(Ellipsize.NONE);
            this.label.clutter_text.set_line_wrap(true);
            this.label.clutter_text.set_line_wrap_mode(imports.gi.Pango.WrapMode.WORD_CHAR);
            this.label.set_height(numberOfLinesNeeded * singleLineHeight);

            this.labelExpanded = true;
        }
    },

    _convertEllipsizeMode: function(configEllipsizeMode) {
        if (this.ellipsizeMode == Shared.TASK_ELLIPSIZE_START) {
            return Ellipsize.START;
        }
        if (this.ellipsizeMode == Shared.TASK_ELLIPSIZE_MIDDLE) {
            return Ellipsize.MIDDLE;
        }
        return Ellipsize.END;
    },

    contractLabel: function() {
        if (this.labelExpanded) {
            this.label.clutter_text.set_ellipsize(this._convertEllipsizeMode(this.ellipsizeMode));
            this.label.clutter_text.set_line_wrap(false);
            this.label.clutter_text.set_line_wrap_mode(imports.gi.Pango.WrapMode.WORD_CHAR);
            this.label.set_height(-1);
            this.labelExpanded = false;
        }
    },

    _init: function(text, urlColor, customUrlColor, truncateLongTasks, expansionMode, maxWidth, ellipsizeMode,
        params) {
        this.parent(params);
        this.ellipsizeMode = ellipsizeMode;
        this.maxWidth = maxWidth;
        if (!('addActor' in TodoMenuItem.prototype)) {
            TodoMenuItem.prototype.addActor = function(element) {
                this.actor.add(element);
            };
        }

        let markupFunction = function(url, color) {
            return '<span foreground="' + color + '"><u>' + url + '</u></span>';
        };
        if (urlColor == Shared.URL_COLOR_TASK) {
            markupFunction = function(url, color) {
                return '<u>' + url + '</u>';
            };
        }
        if (urlColor == Shared.URL_COLOR_CUSTOM) {
            let hexColor = this._RGBAStringtoHexString(customUrlColor);
            markupFunction = function(url, color) {
                return '<span foreground="' + hexColor + '"><u>' + url + '</u></span>';
            };
        }

        let highlighter = new UrlHighlighter.TaskURLHighlighter(text, false, true, markupFunction);
        this.label = highlighter.actor;
        this.addActor(this.label);
        this.label.x_expand = true;

        if (!truncateLongTasks) {
            return;
        }

        this.label.clutter_text.set_ellipsize(this._convertEllipsizeMode(this.ellipsizeMode));
        this.label.set_reactive(true);
        if (expansionMode == Shared.TASK_EXPAND_SCROLL || expansionMode == Shared.TASK_EXPAND_BOTH) {
            this.label.connect('scroll-event', Lang.bind(this, function(o, e) {
                if (e.get_scroll_direction() == Clutter.ScrollDirection.UP) {
                    this.contractLabel();
                    return;
                }
                if (e.get_scroll_direction() == Clutter.ScrollDirection.DOWN) {
                    this.expandLabel();
                    return;
                }
            }));
        }
        this.label.set_style('max-width: ' + maxWidth + 'px');
        this.label.set_track_hover(true);
        this.label.add_style_class_name('todo-txt-task-label');
    },
});
/* vi: set expandtab tabstop=4 shiftwidth=4: */
