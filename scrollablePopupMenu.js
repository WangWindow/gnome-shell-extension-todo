const Lang = imports.lang;
const PopupMenu = imports.ui.popupMenu;
const BoxPointer = imports.ui.boxpointer;
const Gtk = imports.gi.Gtk;
const St = imports.gi.St;

const ScrollablePopupMenu = new Lang.Class({
    Name: 'ScrollablePopupMenu',
    Extends: PopupMenu.PopupMenu,

    _init: function(sourceActor, arrowAlignment, arrowSide) {
        PopupMenu.PopupMenuBase.prototype._init.call(this, sourceActor, 'popup-menu-content');
        this._arrowAlignment = arrowAlignment;
        this._arrowSide = arrowSide;

        this._boxPointer = new BoxPointer.BoxPointer(arrowSide,
                                                     { x_fill: true,
                                                       y_fill: true,
                                                       x_align: St.Align.START });
        this.actor = this._boxPointer.actor;

        this.scroller = new St.ScrollView({
            style_class: 'vfade',
            hscrollbar_policy: Gtk.PolicyType.NEVER,
            vscrollbar_policy: Gtk.PolicyType.AUTOMATIC
        });

        this.boxlayout = new St.BoxLayout({
            vertical: true
        });

        this.scroller.add_actor(this.box);
        this.boxlayout.add(this.scroller);

        this.actor._delegate = this;
        this.actor.style_class = 'popup-menu-boxpointer';

        this._boxPointer.bin.set_child(this.boxlayout);
        this.actor.add_style_class_name('popup-menu');

        global.focus_manager.add_group(this.actor);
        this.actor.reactive = true;

        if (this.sourceActor) {
            this._keyPressId = this.sourceActor.connect('key-press-event', Lang.bind(this, this._onKeyPress));
        }
        this._openedSubMenu = null;
    },

    addMenuItem: function(menuItem, position) {
        this.parent(menuItem, position);
        if (menuItem instanceof PopupMenu.PopupSubMenuMenuItem) {
        menuItem.menu.connect('open-state-changed', Lang.bind(this, function(item, open) {
           menuItem.menu.actor.show();
           let [min_height, preferred_height] = menuItem.menu.actor.get_preferred_height(menuItem.menu.actor.get_width());
           menuItem.menu.actor.set_height(preferred_height);
        }));
        }
    }
});

