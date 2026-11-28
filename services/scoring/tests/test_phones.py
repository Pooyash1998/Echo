from phones import align, normalize_phone, normalize_phones, score


def ops(steps):
    return [s.op for s in steps]


class TestNormalisation:
    def test_vowels_collapse_to_a_i_u(self):
        assert [normalize_phone(p) for p in ["ɑ", "ä", "æ", "ɐ", "ʌ"]] == ["a"] * 5
        assert [normalize_phone(p) for p in ["ɪ", "ɨ"]] == ["i", "i"]
        assert [normalize_phone(p) for p in ["ʊ", "ʉ", "ɯ"]] == ["u", "u", "u"]

    def test_o_e_schwa_stay_distinct(self):
        assert [normalize_phone(p) for p in ["o", "e", "ə"]] == ["o", "e", "ə"]

    def test_length_marks_and_diacritics_stripped(self):
        assert normalize_phone("aː") == "a"
        assert normalize_phone("tʰ") == "t"
        assert normalize_phone("ã") == "a"
        assert normalize_phone("iː") == "i"

    def test_laterals(self):
        assert normalize_phone("ɫ") == "l"
        assert normalize_phone("ʎ") == "l"

    def test_voicing_merge_on(self):
        assert [normalize_phone(p, True) for p in ["p", "d", "g", "ɡ", "z"]] == ["b", "t", "k", "k", "s"]

    def test_voicing_merge_off(self):
        assert [normalize_phone(p, False) for p in ["p", "d", "g", "z"]] == ["p", "d", "g", "z"]

    def test_edge_glottal_and_h_dropped(self):
        assert normalize_phones(["ʔ", "t", "i", "h", "k", "u", "h"]) == ["t", "i", "h", "k", "u"]

    def test_empty_after_normalise_removed(self):
        assert normalize_phones(["ː", "t"]) == ["t"]


class TestAlignment:
    def test_identical(self):
        steps = align(list("tiku"), list("tiku"))
        assert ops(steps) == ["match"] * 4

    def test_substitution(self):
        steps = align(list("tiku"), list("tika"))
        assert ops(steps) == ["match", "match", "match", "sub"]
        assert steps[-1].target == "u" and steps[-1].recognized == "a"

    def test_deletion(self):
        steps = align(list("bulika"), list("bulka"))
        assert ops(steps).count("del") == 1
        assert [s.target for s in steps if s.op == "del"] == ["i"]

    def test_insertion(self):
        steps = align(list("tiku"), list("tiksu"))
        assert ops(steps).count("ins") == 1
        assert [s.recognized for s in steps if s.op == "ins"] == ["s"]

    def test_empty_recognized(self):
        assert ops(align(list("tiku"), [])) == ["del"] * 4

    def test_empty_target(self):
        assert ops(align([], list("ab"))) == ["ins", "ins"]

    def test_backtrace_covers_both_sequences(self):
        t, r = list("tunabiku"), list("tunbikua")
        steps = align(t, r)
        assert [s.target for s in steps if s.target is not None] == t
        assert [s.recognized for s in steps if s.recognized is not None] == r


class TestScore:
    def test_perfect_is_correct(self):
        s = score(list("tiku"), list("tiku"))
        assert s["ppc"] == 1.0 and s["suggestedCorrect"] is True

    def test_one_sub_in_four_is_incorrect(self):
        s = score(list("tiku"), list("tika"))
        assert s["ppc"] == 0.75 and s["suggestedCorrect"] is False

    def test_threshold_085_boundary(self):
        # 7/8 = 0.875 >= 0.85 -> correct
        s = score(list("tunabiku"), list("tunabika"))
        assert s["ppc"] == 0.875 and s["suggestedCorrect"] is True

    def test_two_insertions_block_correct(self):
        s = score(list("tiku"), list("tiskuu"))
        assert s["ppc"] == 1.0 and s["suggestedCorrect"] is False

    def test_one_insertion_allowed(self):
        s = score(list("tiku"), list("tiksu"))
        assert s["ppc"] == 1.0 and s["suggestedCorrect"] is True


class TestD8Affricates:
    def test_voiceless_affricates_map_to_t(self):
        assert [normalize_phone(p) for p in ["tɕ", "ʨ", "ts", "tʃ", "tʂ"]] == ["t"] * 5

    def test_aspirated_affricate(self):
        assert normalize_phone("tɕʰ") == "t"
        assert normalize_phone("tsʰ") == "t"

    def test_voiced_affricates_only_with_merge(self):
        assert normalize_phone("dʒ", True) == "t"
        assert normalize_phone("dʒ", False) == "dʒ"

    def test_vowels_stay_strict(self):
        assert [normalize_phone(p) for p in ["o", "e", "ə", "oː"]] == ["o", "e", "ə", "o"]

    def test_tiku_with_affricate_and_aspiration_matches(self):
        s = score(list("tiku"), normalize_phones(["tɕ", "i", "kʰ", "u"]))
        assert [a["op"] for a in s["alignment"]] == ["match"] * 4
        assert s["ppc"] == 1.0 and s["suggestedCorrect"] is True

    def test_real_error_still_counts(self):
        # The macOS voice heard "tɕ i kʰ o": the o is a real mismatch.
        s = score(list("tiku"), normalize_phones(["tɕ", "i", "kʰ", "o"]))
        assert s["ppc"] == 0.75 and s["suggestedCorrect"] is False
