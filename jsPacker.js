function unpack_priorities_tuple(tuple) {
    return [tuple.get_child_value(0).get_string()[0], tuple.get_child_value(1).get_boolean(), tuple.get_child_value(2).get_boolean()];
}

function unpack_priorities_dictionary(prio_dict, target) {
    for (let j = 0; j < prio_dict.n_children(); j++) {
        let dict = prio_dict.get_child_value(j);
        for (let i = 0; i < dict.n_children() - 1;) {
            target[dict.get_child_value(i).get_string()[0]] = unpack_priorities_tuple(dict.get_child_value(i + 1));
            i += 2;
        };
    }
}

}
/* vi: set expandtab tabstop=4 shiftwidth=4: */
