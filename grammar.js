// Aims to parse XML Property Lists that `plutil -lint` accepts, so it is looser than Apple's DTD.
// Validation is left to `plutil`, so a clean parse does not mean the file is valid.
const rules = {
  document: $ => seq(optional($.xmldecl), repeat($.doctype), $._value),
  xmldecl: _ => token(seq("<?xml", /[^?]*/, "?>")),
  doctype: _ => token(seq("<!DOCTYPE", /[^>]*/, ">")),

  // _object follows Apple's DTD, while _value follows what Apple's parser accepts.
  _object: $ => choice($.array, $.dict, $.string, $.data, $.date, $.boolean, $.real, $.integer),
  _value: $ => choice($._object, $.plist, $.key),
  plist: $ => element("plist", $._value),

  array: $ => element("array", $._value),
  dict: $ => element("dict", $.pair),
  pair: $ => seq($.key, $._value),
  key: $ => element("key", $._pcdata),

  string: $ => element("string", $._pcdata),
  data: $ => element("data", $._pcdata),
  date: $ => element("date", $._pcdata),

  boolean: $ => choice($.true, $.false),
  true: _ => literal("true"),
  false: _ => literal("false"),
  real: $ => element("real", $._pcdata),
  integer: $ => element("integer", $._pcdata),

  _pcdata: $ => choice($.text, $.entity, $.cdata),
  text: _ => /[^<&]+/,
  entity: _ => /&(#x?[0-9A-Fa-f]*|[a-z]+);/,
  // Tree-sitter regexes have no lookahead, so these spell it out by hand.
  cdata: _ => token(seq("<![CDATA[", /(\]?[^\]]|\]\]+[^\]>])*\]*/, "]]>")),
  comment: _ => token(seq("<!--", /(-?[^-]|--+[^->])*-*/, "-->")),
  instruction: _ => token(seq("<?", /([^?]|\?+[^?>])*\?*/, "?>")),
};

export default grammar({ name: "plist", extras: $ => [/\s/, $.comment, $.instruction], rules });

// helpers -----------------------------------------------------------------------------------------

function element(name, child) {
  const empty = tag(seq(`<${name}`, optional(/\s[^>]*/), "/>"));
  const open = tag(seq(`<${name}`, optional(/\s[^>]*/), ">"));
  const close = tag(seq(`</${name}`, /\s*/, ">"));
  // Both empty and open match `<key />`, and Tree-sitter settles the tie by taking the first one.
  return choice(empty, seq(open, repeat(child), close));
}

// Gives every tag the same node name, so that one query can highlight them all.
function tag(rule) {
  return alias(token(rule), "tag");
}

// Splits the tag so that the name can be highlighted as a boolean, apart from its brackets.
function literal(name) {
  const empty = tag(seq(optional(/\s[^>]*/), "/>"));
  const open = tag(seq(optional(/\s[^>]*/), ">"));
  const close = seq(tag("</"), name, tag(">"));
  return seq(tag("<"), name, choice(empty, seq(open, close)));
}
