// Tests of src/core.h. Run from the repo root: powershell -ExecutionPolicy Bypass -File build.ps1 -Test
#include <cstdio>

#include "core.h"

static int g_fail = 0, g_pass = 0;

#define CHECK(...)                                                      \
  do {                                                                  \
    if (__VA_ARGS__) {                                                  \
      g_pass++;                                                         \
    } else {                                                            \
      g_fail++;                                                         \
      std::printf("FAIL %s:%d  %s\n", __FILE__, __LINE__, #__VA_ARGS__); \
    }                                                                   \
  } while (0)

using namespace core;

static std::string J(std::string_view s) {
  std::string o;
  Json(o, s);
  return o;
}

int main() {
  CHECK(J("a\"b\\c\n\x01") == "\"a\\\"b\\\\c\\n\\u0001\"");
  CHECK(J("薪資") == "\"薪資\"");
  CHECK(J("{\"schema\":1}") == "\"{\\\"schema\\\":1}\"");
  CHECK(Trim("  x \r\n") == "x");
  CHECK(Lines("a\nb").size() == 2 && Lines("").empty());

  CHECK(ParseInt("0", 0, 60) == 0 && ParseInt("60", 0, 60) == 60 && ParseInt("007", 0, 60) == 7);
  CHECK(ParseInt("61", 0, 60) == -1 && ParseInt("-1", 0, 60) == -1 && ParseInt("", 0, 60) == -1);
  CHECK(ParseInt("1e2", 0, 999) == -1 && ParseInt("1234567", 0, 9999999) == -1);

  CHECK(IsInputs("") && IsInputs("50000") && IsInputs("50000,0,1.5,0") && IsInputs("0.5"));
  CHECK(!IsInputs(",") && !IsInputs("1,") && !IsInputs(",1") && !IsInputs("1,,2") && !IsInputs(".5") && !IsInputs("1.2.3"));
  CHECK(!IsInputs("1, 2") && !IsInputs("-1") && !IsInputs("1e3") && !IsInputs(std::string(kMaxInputs + 1, '1')));

  const Settings d = LoadSettings("");
  CHECK(d.lang == "auto" && d.year == 0 && d.inputs.empty());
  CHECK(LoadSettings("lang=zh-TW\r\n").lang == "zh-TW");
  CHECK(LoadSettings("lang=fr").lang == "auto");
  CHECK(LoadSettings("junk\nother=1\nlang = en").lang == "en");
  CHECK(LoadSettings("year=2027\r\n").year == 2027 && LoadSettings("year=0").year == 0);
  CHECK(LoadSettings("year=1899").year == 0 && LoadSettings("year=20270").year == 0 && LoadSettings("year=x").year == 0);
  CHECK(LoadSettings("inputs=50000,0,1.5\r\n").inputs == "50000,0,1.5" && LoadSettings("inputs=junk").inputs.empty());

  Settings s;
  s.lang = "en";
  s.year = 2027;
  s.inputs = "48000,0,2,6,1.5";
  const Settings r = LoadSettings(SaveSettings(s));
  CHECK(r.lang == "en" && r.year == 2027 && r.inputs == "48000,0,2,6,1.5");
  CHECK(SettingsJson(s) == "{\"lang\":\"en\",\"year\":2027,\"inputs\":\"48000,0,2,6,1.5\"}");
  CHECK(LoadSettings(SaveSettings(Settings{})).inputs.empty());
  CHECK(!SetValue(s, "year", "1800") && s.year == 2027);
  CHECK(!SetValue(s, "inputs", "x") && s.inputs == "48000,0,2,6,1.5");
  CHECK(SetValue(s, "inputs", "") && s.inputs.empty());
  CHECK(!SetValue(s, "colour", "red"));
  CHECK(SetValue(s, " year ", " 2026 ") && s.year == 2026);

  CHECK(LooksLikeRules("{\"schema\":1}") && LooksLikeRules(" {}\r\n"));
  CHECK(!LooksLikeRules("") && !LooksLikeRules("[]") && !LooksLikeRules("{") && !LooksLikeRules("null"));
  CHECK(!LooksLikeRules("{" + std::string(kMaxRules, ' ') + "}"));

  std::printf("%d passed, %d failed\n", g_pass, g_fail);
  return g_fail ? 1 : 0;
}
