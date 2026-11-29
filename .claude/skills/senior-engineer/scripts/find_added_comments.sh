#!/usr/bin/env bash
set -euo pipefail

usage() {
    cat <<'USAGE'
Usage: find_added_comments.sh [BASE]
       find_added_comments.sh --removed [BASE]
       find_added_comments.sh --self-test

Run from anywhere inside a git repository. Prints candidate lines as file:line: text.

  (no option)  comment lines added since the merge base with BASE, including uncommitted
               edits and untracked files; changed files of an unknown type are named on stderr
  --removed    every line your uncommitted edits removed that this branch did not add
  --self-test  check that every comment shape is detected
  BASE         the branch the pull request targets (default: the remote's default branch)
USAGE
}

HEADER_PATH='
function header_path(header) {
    header = substr(header, 5)
    sub(/\t$/, "", header)
    sub(/^[ab]\//, "", header)
    return header
}
'

SCANNER='
function kind_of(path,    name, extension) {
    name = path
    sub(/^.*\//, "", name)
    if (name ~ /^(Dockerfile|Containerfile)/ || name == "Makefile") return "hash"
    if (name ~ /^\.(env|gitignore|dockerignore|editorconfig)/) return "hash"
    extension = name
    sub(/^.*\./, "", extension)
    extension = tolower(extension)
    if (extension ~ /^(ts|tsx|mts|cts|js|jsx|mjs|cjs|json|jsonc|json5|css|scss|less|java|kt|kts|swift|go|rs|c|h|cc|cpp|hpp|cs|scala|dart|proto|prisma|gradle)$/) return "slash"
    if (extension ~ /^(vue|svelte|astro|html|htm|mdx|xml|svg)$/) return "markup"
    if (extension ~ /^(tf|tofu|hcl|php)$/) return "both"
    if (extension ~ /^(yaml|yml|toml|ini|cfg|conf|properties|gql|graphql|sh|bash|zsh|py|rb|mk|dockerfile)$/) return "hash"
    if (extension == "sql") return "sql"
    if (extension ~ /^(md|markdown|txt|csv|lock|snap|map)$/) return "skip"
    return ""
}
function track_block(text, line_marker,    i, c, two, quote) {
    if (!index(text, "/*") && !index(text, "*/")) return
    for (i = 1; i <= length(text); i++) {
        c = substr(text, i, 1)
        two = substr(text, i, 2)
        if (in_block) {
            if (two == "*/") { in_block = 0; i++ }
        } else if (c == "\\") {
            i++
        } else if (quote != "") {
            if (c == quote) quote = ""
        } else if (two == "/*") {
            in_block = 1
            i++
        } else if (two == line_marker) {
            return
        } else if (c == "\"" || c == "\047" || c == "`") {
            quote = c
        }
    }
}
function track_markup(text,    at) {
    while (1) {
        at = index(text, in_markup ? "-->" : "<!--")
        if (!at) return
        text = substr(text, at + (in_markup ? 3 : 4))
        in_markup = !in_markup
    }
}
function is_comment(text, kind,    found) {
    found = 0
    if (kind == "slash" || kind == "markup" || kind == "both") {
        if (in_block) found = 1
        if (text ~ /^[ \t]*(\/\/|\/\*|\*|\{\/\*)/) found = 1
        if (text ~ /\{\/\*/ || text ~ /[ \t]\/\*/ || text ~ /[^:\/]\/\//) found = 1
        track_block(text, "//")
    }
    if (kind == "sql") {
        if (in_block) found = 1
        if (text ~ /^[ \t]*(--|\/\*)/ || text ~ /[ \t](--|\/\*)/) found = 1
        track_block(text, "--")
    }
    if (kind == "markup") {
        if (in_markup || index(text, "<!--")) found = 1
        track_markup(text)
    }
    if (kind == "hash" || kind == "both") {
        if (text ~ /^[ \t]*#/ && text !~ /^#!/) found = 1
        if (text ~ /[^ \t][ \t]+#/) found = 1
    }
    return found
}
/^diff --git / { in_hunk = 0; link = 0; next }
!in_hunk && / 1[26]0000$/ { link = 1; next }
!in_hunk && /^\+\+\+ / { path = header_path($0); kind = link ? "skip" : kind_of(path); next }
/^@@ / {
    in_hunk = 1
    in_block = 0
    in_markup = 0
    split($3, range, ",")
    line = substr(range[1], 2) + 0
    next
}
in_hunk {
    mark = substr($0, 1, 1)
    if (mark != " " && mark != "+") next
    text = substr($0, 2)
    if (kind == "" && line == 1 && text ~ /^#!/) kind = "hash"
    if (kind == "") {
        if (mark == "+") unknown[path] = 1
    } else if (is_comment(text, kind) && mark == "+") {
        printf "%s:%d: %s\n", path, line, text
    }
    line++
}
END {
    for (path in unknown) print "not scanned (unknown file type), check by hand: " path > "/dev/stderr"
}
'

scan_added() {
    awk "$HEADER_PATH$SCANNER"
}

unified_diff() {
    git -c core.quotepath=off diff --no-color --no-ext-diff --no-textconv \
        --src-prefix=a/ --dst-prefix=b/ "$@"
}

diff_since() {
    local merge_base=$1 path
    unified_diff -U1000000 "$merge_base" --
    git ls-files --others --exclude-standard -z | while IFS= read -r -d '' path; do
        [[ -f "$path" && ! -L "$path" ]] || continue
        unified_diff -U0 --no-index -- /dev/null "$path" || true
    done
}

removed_but_not_added() {
    local merge_base=$1
    ADDED_BY_BRANCH=$(mktemp)
    trap 'rm -f "$ADDED_BY_BRANCH"' EXIT
    unified_diff -U0 "$merge_base" HEAD -- | awk '
        /^diff --git / { in_hunk = 0; next }
        /^@@ / { in_hunk = 1; next }
        in_hunk && /^\+/ { text = substr($0, 2); sub(/^[ \t]+/, "", text); print text }
    ' >"$ADDED_BY_BRANCH"
    unified_diff -U0 HEAD -- | awk -v added="$ADDED_BY_BRANCH" "$HEADER_PATH"'
        BEGIN { while ((getline entry < added) > 0) seen[entry] = 1 }
        /^diff --git / { in_hunk = 0; next }
        !in_hunk && /^--- / { path = header_path($0); next }
        /^@@ / { in_hunk = 1; split($2, range, ","); line = substr(range[1], 2) + 0; next }
        in_hunk && /^-/ {
            text = substr($0, 2)
            trimmed = text
            sub(/^[ \t]+/, "", trimmed)
            if (trimmed != "" && !(trimmed in seen)) printf "%s:%d: %s\n", path, line, text
            line++
        }
    '
}

resolve_base() {
    local requested=$1 candidate
    if [[ -n "$requested" ]]; then
        if git rev-parse --quiet --verify "$requested^{commit}" >/dev/null; then
            echo "$requested"
            return
        fi
        echo "Unknown base: $requested" >&2
        return 1
    fi
    for candidate in "$(git symbolic-ref --quiet --short refs/remotes/origin/HEAD || true)" \
        origin/main origin/master main master; do
        if [[ -n "$candidate" ]] && git rev-parse --quiet --verify "$candidate^{commit}" >/dev/null; then
            echo "$candidate"
            return
        fi
    done
    echo "No base branch found. Pass the one the pull request targets, for example origin/release." >&2
    return 1
}

self_test() {
    local expected found
    expected="probe.tsx:1 probe.tsx:2 probe.tsx:3 probe.tsx:4 probe.tsx:5 probe.tsx:6 probe.tsx:7 probe.tsx:8 probe.tsx:9 probe.tsx:12"
    expected+=" probe.yml:1 probe.yml:2 probe.html:1 probe.html:2 probe.html:3 probe.sql:1"
    found=$(
        printf '%s\n' \
            'diff --git a/probe.tsx b/probe.tsx' '--- a/probe.tsx' '+++ b/probe.tsx' '@@ -1,2 +1,14 @@' \
            '+    // a plain line comment' \
            '+    /** a one-line block */' \
            '+     * a continuation line of a block' \
            '+    {/* a JSX comment */}' \
            '+    const x = 1 // a trailing comment' \
            '+    const y = 2 /* a trailing block */' \
            '+    {/*' \
            '+      a block line with no leading star' \
            '+    */}' \
            '+    const glob = "src/*"' \
            '     /*' \
            '+      a line added inside an existing block' \
            '     */' \
            '+    const z = 3' \
            'diff --git a/probe.yml b/probe.yml' '--- a/probe.yml' '+++ b/probe.yml' '@@ -0,0 +1,3 @@' \
            '+# a hash comment' \
            '+key: value #a trailing hash comment' \
            '+key: value' \
            'diff --git a/probe.html b/probe.html' '--- a/probe.html' '+++ b/probe.html' '@@ -0,0 +1,4 @@' \
            '+<!--' \
            '+  inside an HTML comment' \
            '+-->' \
            '+<p>text</p>' \
            'diff --git a/probe.sql b/probe.sql' '--- a/probe.sql' '+++ b/probe.sql' '@@ -0,0 +1,2 @@' \
            '+-- a SQL comment' \
            '+SELECT 1' |
            scan_added | awk -F: '{ printf "%s%s:%s", separator, $1, $2; separator = " " }'
    )
    if [[ "$found" != "$expected" ]]; then
        printf 'self-test FAILED\nexpected: %s\nfound:    %s\n' "$expected" "$found" >&2
        return 1
    fi
    echo "self-test passed"
}

main() {
    local mode=added requested="" argument base merge_base
    for argument in "$@"; do
        case "$argument" in
            -h | --help)
                usage
                return
                ;;
            --self-test)
                self_test
                return
                ;;
            --removed) mode=removed ;;
            -*)
                echo "Unknown option: $argument" >&2
                usage >&2
                return 2
                ;;
            *)
                if [[ -n "$requested" ]]; then
                    echo "Name one base, not both $requested and $argument" >&2
                    return 2
                fi
                requested=$argument
                ;;
        esac
    done
    cd "$(git rev-parse --show-toplevel)"
    base=$(resolve_base "$requested")
    if ! merge_base=$(git merge-base "$base" HEAD); then
        echo "No merge base between $base and HEAD (a shallow clone?). Fetch more history or name another base." >&2
        return 1
    fi
    echo "base: $base (merge base ${merge_base:0:9})" >&2
    if [[ $mode == removed ]]; then
        removed_but_not_added "$merge_base"
    else
        diff_since "$merge_base" | scan_added
    fi
}

main "$@"
