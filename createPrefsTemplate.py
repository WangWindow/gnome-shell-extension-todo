#!/usr/bin/env python3
import json
import xml.etree.ElementTree as ET
import sys


def generate_id(name, suffix):
    return name.lower().replace(' ', '-') + "-" + suffix


def set_row_texts(row, data):
    row.find('./property[@name="title"]').text = data['human_name']
    row.find('./property[@name="tooltip-text"]').text = data['help']


def create_widget(template, name, widget_type, data):
    widget = ET.parse(template)
    row = widget.find('./object[@id="widget-id"]')
    row.set('id', generate_id(name, widget_type))
    set_row_texts(row, data)
    return widget


def create_path_field(name, data, parent):
    widget = create_widget('preferences/pathWidget.xml', name, 'path', data)

    widget.find('.//object[@id="image-id"]').set('id', generate_id(name, 'image'))

    parent.append(widget.getroot())


def create_boolean_field(name, data, parent):
    widget = create_widget('preferences/booleanWidget.xml', name, 'row', data)

    activatable_widget_name = generate_id(name, 'switch')
    widget.find('.//property[@name="activatable-widget"]').text = activatable_widget_name

    widget.find('.//object[@id="switch-id"]').set('id', activatable_widget_name)

    parent.append(widget.getroot())


def create_integer_field(name, data, parent):
    widget = create_widget('preferences/integerWidget.xml', name, 'combo', data)
    items = widget.find('.//property[@name="model"]/object/items')
    if 'extra_params' in data and 'options' in data['extra_params']:
        for item in data['extra_params']['options']:
            ET.SubElement(items, 'item', {'translatable': 'yes'}).text = data['extra_params']['options'][item]

    parent.append(widget.getroot())


def create_string_field(name, data, parent):
    widget = create_widget('preferences/stringWidget.xml', name, 'string', data)

    activatable_widget_name = generate_id(name, 'entry')
    widget.find('.//property[@name="activatable-widget"]').text = activatable_widget_name

    widget.find('.//object[@id="entry-id"]').set('id', activatable_widget_name)

    parent.append(widget.getroot())


def create_color_widget(name, data, parent):
    widget = create_widget('preferences/colorWidget.xml', name, 'color', data)

    activatable_widget_name = generate_id(name, 'color-button')
    widget.find('.//property[@name="activatable-widget"]').text = activatable_widget_name

    widget.find('.//object[@id="color-button-id"]').set('id', activatable_widget_name)

    parent.append(widget.getroot())


def create_spin_widget(name, data, parent):
    widget = create_widget('preferences/spinWidget.xml', name, 'spin', data)

    adjustment_id = generate_id(name, 'adjustment')
    widget.find('.//object[@id="spin-button-id"]/property[@name="adjustment"]').text = adjustment_id
    widget.find('.//object[@id="spin-button-id"]').set('id', generate_id(name, 'spin-button'))

    widget.find(
        './/object[@id="adjustment-id"]/property[@name="lower"]').text = str(data['extra_params']['range']['min'])
    widget.find(
        './/object[@id="adjustment-id"]/property[@name="upper"]').text = str(data['extra_params']['range']['max'])
    widget.find(
        './/object[@id="adjustment-id"]/property[@name="step_increment"]').text = str(data['extra_params']['range']['step'])
    widget.find('.//object[@id="adjustment-id"]').set('id', adjustment_id)

    parent.append(widget.getroot())


def create_custom_widget_field(name, data, parent):
    if data['widget'] == 'color':
        create_color_widget(name, data, parent)
    elif data['widget'] == 'spin':
        create_spin_widget(name, data, parent)
    else:
        print('Unhandled custom widget: ' + data['widget'])


def create_help_field(name, data, parent):
    header_suffix = parent.find('.//property[@name="header-suffix"]')
    if header_suffix:
        raise OverflowError("{0} can only contain one help link".format(parent.find('./property[@name="title"]').text))

    widget = ET.parse('preferences/helpWidget.xml')
    button = widget.find('./object[@id="button-id"]')
    button.set('id', generate_id(name, 'help-button'))
    parent.append(widget.getroot())


def create_shortcut_field(name, data, parent):
    widget = create_widget('preferences/shortcutWidget.xml', name, 'shortcut', data)
    widget.find('.//object[@id="accelerator_label"]').set('id', generate_id(name, 'shortcut-accelerator-label'))
    parent.append(widget.getroot())


def create_setting(name, data, parent, parent_name):
    if 'widget' in data:
        create_custom_widget_field(name, data, parent)
    elif data['type'] == 'path':
        create_path_field(name, data, parent)
    elif data['type'] == 'boolean':
        create_boolean_field(name, data, parent)
    elif data['type'] == 'integer':
        create_integer_field(name, data, parent)
    elif data['type'] == 'string':
        create_string_field(name, data, parent)
    elif data['type'] == 'help':
        create_help_field(name, data, parent)
    elif data['type'] == 'shortcut':
        create_shortcut_field(name, data, parent)
    else:
        print('Unhandled type: ' + data['type'], file=sys.stderr)


def create_subcategory(name, data, parent, parent_name):
    child = ET.parse('preferences/subcategoryWidget.xml').getroot()
    subcat = child.find('.//object[@id="group-id"]')
    subcat.find('./property[@name="title"]').text = name
    subcat.set('id', generate_id(name, 'group'))

    parent.append(child)

    for setting in [setting for setting in data if 'type' in data[setting] and data[setting]['type'] not in
                    ['subcategory', 'subsection']]:
        create_setting(setting, data[setting], subcat, name)


def create_category(name, data, parent):
    cat = ET.parse('preferences/categoryWidget.xml').getroot()
    cat.set('id', generate_id(name, 'page'))
    cat.find('./property[@name="name"]').text = name.lower()
    cat.find('./property[@name="title"]').text = name
    cat.find('./property[@name="icon-name"]').text = data['icon-name']

    parent.append(cat)

    for subcategory in [subcat for subcat in data if 'type' in data[subcat] and data[subcat]['type'] in ['subcategory',
                                                                                                         'subsection']]:
        create_subcategory(subcategory, data[subcategory], cat, name)


with open('settings.json') as settings:
    data = json.load(settings)

template = ET.Element('interface')
template.set('domain', 'todotxt')
for category in [cat for cat in data if data[cat]['type'] == 'category']:
    create_category(category, data[category], template)

ET.indent(template)
ET.ElementTree(template).write('prefs.xml', xml_declaration=True, encoding='utf-8')
