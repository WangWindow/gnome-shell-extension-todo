#!/bin/sh

# usage: export_revision(repo, rev, export_directory)
export_revision() {
    REPO=$1
    REV=$2
    EXPORT=$3
    if [ -z $REPO ]; then
        echo "No repository specified"
        exit 1
    fi
    if [ -z $REV ]; then
        echo "No revision specified"
        exit 1
    fi
    if [ -z $EXPORT ]; then
        echo "No export directory specified"
        exit 1
    fi
    vcs-tool --repository $REPO --rev $REV --export $EXPORT
}

# usage: export_git_revision(repo, rev, export_directory)
export_git_revision() {
    REPO="git+"${1}
    export_revision $REPO $2 $3
}

# usage: export_hg_revision(repo, rev, export_directory)
export_hg_revision() {
    REPO="hg+"${1}
    export_revision $REPO $2 $3
}

export_git_revision "https://github.com/bartlibert/GjsUnit.git" "8749de3bb6683e4d70ca8917ab2c78b2a6be6267" "$(pwd)/third_party/gjsunit"
export_git_revision "https://github.com/jfd/optparse-js.git" "e707fa8a3e3ed96b263c5352ad15578196a68cbe" "$(pwd)/third_party/optparse"
export_hg_revision "https://bitbucket.org/bartl/logdecorator" "54db3d98a44668996c2bfdddae05ce2d603bff87" "$(pwd)/third_party/logDecorator"
export_git_revision "https://github.com/jmhobbs/jsTodoTxt.git" "68bff171ab3340feaf641c5806e2cff32e198d87" "$(pwd)/third_party/jsTodoTxt"
export_git_revision "https://github.com/silentmatt/js-expression-eval.git" "d8a1675dcf754794ddaa8c24bba4cc076befaef2" "$(pwd)/third_party/js_expression_eval"
export_hg_revision "https://bitbucket.org/bartl/logger" "49667742c7c9e42b580c809aa7e576c95b0ad64a" "$(pwd)/third_party/logger"
