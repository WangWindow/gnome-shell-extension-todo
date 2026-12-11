import St from 'gi://St';

import { PopupMenu } from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const MENU_MAX_HEIGHT_RATIO = 0.65;

/**
 * Popup menu with a scrollable task list.
 *
 * The input method candidate popup lives in the compositor input panel group,
 * which is a sibling of the shell menu layer. PopupMenu.open() raises the menu
 * above every sibling, so the candidate popup would end up behind the menu
 * while typing in the new task or edit entry. Lowering the menu below the
 * input panel group keeps the candidate popup visible.
 */
export class ScrollablePopupMenu extends PopupMenu {
    constructor(sourceActor, arrowAlignment, arrowSide) {
        super(sourceActor, arrowAlignment, arrowSide);

        this._boxPointer.bin.set_child(null);

        this._scroller = new St.ScrollView({
            hscrollbar_policy: St.PolicyType.NEVER,
            vscrollbar_policy: St.PolicyType.AUTOMATIC,
            x_expand: true,
        });
        this._scroller.add_child(this.box);
        this._boxPointer.bin.add_child(this._scroller);

        this._boxPointer.bin.style_class = 'popup-menu-content';
        this.box.style_class = '';
        this.box.set_style('padding: 0;');

        this.box.connect('notify::preferred-height', () => this._updateHeight());
    }

    _updateHeight() {
        const monitor = Main.layoutManager.primaryMonitor;
        if (monitor === null)
            return;
        const maxHeight = Math.max(200, Math.floor(monitor.height * MENU_MAX_HEIGHT_RATIO));
        const [, naturalHeight] = this.box.get_preferred_height(-1);
        this._scroller.set_height(Math.min(naturalHeight, maxHeight));
    }

    updateHeight() {
        this._updateHeight();
    }

    _lowerBelowInputPanel() {
        const inputPanel = global.compositor.get_input_panel_group?.();
        if (!inputPanel)
            return;

        const parent = this.actor.get_parent();
        if (parent === null || parent !== inputPanel.get_parent())
            return;

        parent.set_child_below_sibling(this.actor, inputPanel);
    }

    open(params = {}) {
        const opened = super.open(params);
        if (opened) {
            this._updateHeight();
            this._lowerBelowInputPanel();
        }
        return opened;
    }
}
