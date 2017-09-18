#!/bin/sh

# usage: export_revision(repo, rev, export_directory)
export_revision() {
    REPO=$1
    REV=$2
    EXPORT=$3
    if [ -z "$REPO" ]; then
        echo "No repository specified"
        exit 1
    fi
    if [ -z "$REV" ]; then
        echo "No revision specified"
        exit 1
    fi
    if [ -z "$EXPORT" ]; then
        echo "No export directory specified"
        exit 1
    fi
    vcs-tool --repository "$REPO" --rev "$REV" --find-revision-number 2> /dev/null
    if [ "$?" != "0" ]; then
        echo "Revision not found locally, removing cached version"
        rm -rf "$(vcs-tool --repository "$REPO" --find-directory)"
    fi
    vcs-tool --repository "$REPO" --rev "$REV" --export "$EXPORT"
}

# usage: export_git_revision(repo, rev, export_directory)
export_git_revision() {
    REPO="git+"${1}
    export_revision "$REPO" "$2" "$3"
}

# usage: export_hg_revision(repo, rev, export_directory)
export_hg_revision() {
    REPO="hg+"${1}
    export_revision "$REPO" "$2" "$3"
}

export_git_revision "https://github.com/bartlibert/GjsUnit.git" "a94239d6fb4896fd1491646eeeff105e895bd8c5" "$(pwd)/third_party/gjsunit"
export_git_revision "https://github.com/jfd/optparse-js.git" "e707fa8a3e3ed96b263c5352ad15578196a68cbe" "$(pwd)/third_party/optparse"
export_hg_revision "https://bitbucket.org/bartl/logdecorator" "ee56d57b1ca87a62281fb24844e929202a787b55" "$(pwd)/third_party/logDecorator"
export_git_revision "https://github.com/jmhobbs/jsTodoTxt.git" "5f8e38200924dae93008ea25f4bc4ca6bbf65a93" "$(pwd)/third_party/jsTodoTxt"
export_git_revision "https://github.com/silentmatt/js-expression-eval.git" "c5bb1dbf131f28d89c25125cc4e0c6d8ca98d764" "$(pwd)/third_party/js_expression_eval"
export_hg_revision "https://bitbucket.org/bartl/logger" "f1cc673f157a844c3c21b8bd094ba086d8185d9f" "$(pwd)/third_party/logger"
