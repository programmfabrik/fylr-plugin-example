// tags_to_field.js is an example of a db_pre_save step that also runs in
// "base fields only" saves (manifest "base_fields_only: true", fylr #83046).
// It keeps the field "tags_text" of a record in step with its tags.
//
// Such a step runs in two kinds of save, and info.base_fields_only tells them
// apart:
//
//   regular save            the record comes with all its field values, the
//                           step writes the ids of the tags into "tags_text"
//
//   base fields only save   the tag menu of the frontend, a group edit of only
//                           tags or pool: fylr sends no field values and
//                           cannot store any, an answer with a field value
//                           fails the save. The step leaves "tags_text" alone
//                           and only notes the tags in _comment, which such a
//                           save stores. "tags_text" follows with the next
//                           regular save.

let input = ''
process.stdin.on('data', d => {
    try {
        input += d.toString()
    } catch (e) {
        console.error(`Could not read input into string: ${e.message}`, e.stack)
        process.exit(1)
    }
})

process.stdin.on('end', () => {
    let data
    try {
        data = JSON.parse(input)
    } catch (e) {
        console.error(`Could not parse input: ${e.message}`, e.stack)
        process.exit(1)
    }

    // set by fylr only in a base fields only save
    const baseFieldsOnly = data.info?.base_fields_only === true

    const changed = []
    data.objects.forEach(obj => {
        const ot = obj._objecttype
        const tagIds = (obj._tags || [])
            .map(tag => tag._id)
            .sort((a, b) => a - b)
            .join(",")

        if (baseFieldsOnly) {
            obj._comment = `base fields only save, tags: ${tagIds}`
        } else {
            if (obj[ot].tags_text === tagIds) {
                return // nothing to change
            }
            obj[ot].tags_text = tagIds
        }
        // _current is echoed back by fylr, it is not part of the answer
        delete (obj._current)
        delete (obj._path)
        changed.push(obj)
    })

    // only the changed objects, [] means "nothing changed"
    console.log(JSON.stringify({ "objects": changed }))
})
