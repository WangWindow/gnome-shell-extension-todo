# lists gnome-shell extension

This expands on the todo.txt extension and allows you to manage general purpose lists in addition to a simple [todo.txt](http://todotxt.com/ "Todo.txt homepage") file all from the gnome-shell.

##Screenshots

Lists extension in gnome-shell panel

![Panel Screenshot](https://bitbucket.org/nneko/lists-nneko.b-gmail.com/raw/4cba24fe54a2238d773235378fd5825b9044e077/screenshots/lists-extension-in-panel.png "Lists extension in gnome-shell panel")

Viewing list items

![Item view screenshot](https://bitbucket.org/nneko/lists-nneko.b-gmail.com/raw/ddf34b9a793b9a54cff80e8a552c5a8c6494081f/screenshots/lists-extension-expanded.png "Viewing lists items")

Editing grouped and contextualized list items

![Edit screenshot](https://bitbucket.org/nneko/lists-nneko.b-gmail.com/raw/4cba24fe54a2238d773235378fd5825b9044e077/screenshots/lists-extension-edit-grouped-contexted-items.png "Editing lists items")

Preferences:

![Preferences screenshot](https://bitbucket.org/nneko/lists-nneko.b-gmail.com/raw/ddf34b9a793b9a54cff80e8a552c5a8c6494081f/screenshots/lists-extension-preferences.png "Lists preferences")

##Features

* Adding new items
* Marking items as completed
* Deleting items
* Show items by grouped or contexts
* Auto-achive of done/expired items to done.txt
* items are sorted by priority
* Expired but not archived items are shown in italic text and include "archive" button
* Editing items
* Changes to the backend lists via other ways in the filesystems are reflected in the extension
* Items can be shown in a specific style, based on the priority

##Installation

* Put the code in ~/.local/share/gnome-shell/extensions/lists\@nneko.b\@gmail.com/
* Execute glib-compile-schemas ~/.local/share/gnome-shell/extensions/lists\@nneko.b\@gmail.com/schemas
* Enable the extension with gnome-tweak-tool
* Configure the extension with gnome-shell-extension-preferences

##Credits

Based on:

* [Gnome3 Project](http://www.gnome3.org "Gnome 3 Home") by Gnome Project Contributors
* [todo.txt](http://todotxt.com/ "Todo.txt homepage") by Gina Trapani and others
* [jsTodoTxt](https://github.com/jmhobbs/jsTodoTxt "jsTodoTxt homepage") by John Hobbs
* [Todo list](https://extensions.gnome.org/extension/162/todo-list/) by bsaleil
* [SettingsCenter](https://extensions.gnome.org/extension/341/settingscenter/) by Xes
* [todo.txt](https://bitbucket.org/bartl/todo.txt-bart.libert.gmail.com) by Bart Libert 

##Licence
Code released under GPLv2+

