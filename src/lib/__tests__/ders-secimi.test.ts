import test from "node:test";
import assert from "node:assert/strict";
import { dersSecenekleri, formatBul, numaradanDers, tumTestler } from "../deneme/format.ts";
import { bransSecenekleri } from "../deneme/brans.ts";
import { dersGecisi } from "../deneme/gecis.ts";
import type { DenemeTaslak, HavuzSoru } from "../deneme/havuz.ts";

test("11. sınıf PDF içeriğinde dersler tek tek listelenir", () => {
  const adlar = dersSecenekleri(formatBul("11")).map((s) => s.ad);
  for (const d of ["Türkçe", "Matematik", "Geometri", "Fizik", "Kimya", "Biyoloji", "Tarih", "Coğrafya", "Felsefe", "Din Kültürü"]) {
    assert.ok(adlar.includes(d), d);
  }
  assert.ok(adlar.includes("Fen Bilimleri tamamı (Fizik + Kimya + Biyoloji)"));
  const fizik = dersSecenekleri(formatBul("11")).find((s) => s.ad === "Fizik")!;
  assert.equal(tumTestler(formatBul("11"))[fizik.testIndex].ad, "Fen Bilimleri");
  assert.equal(fizik.ders, "Fizik");
});

test("AYT ve LGS seçenekleri", () => {
  const ayt = dersSecenekleri(formatBul("AYT")).map((s) => s.ad);
  assert.ok(ayt.includes("Geometri") && ayt.includes("Matematik") && ayt.includes("Türk Dili ve Edebiyatı"));
  assert.equal(new Set(ayt).size, ayt.length, "adlar tekil");
  const lgs = dersSecenekleri(formatBul("LGS")).map((s) => s.ad);
  assert.deepEqual(lgs.slice(0, 2), ["Türkçe", "T.C. İnkılap Tarihi ve Atatürkçülük"]);
});

test("TYT matematik: 1–30 Matematik, 31–40 Geometri; branşta Geometri seçilebilir", () => {
  const t = tumTestler(formatBul("TYT")).find((x) => x.ad === "Temel Matematik")!;
  assert.equal(numaradanDers(t, 30), "Matematik");
  assert.equal(numaradanDers(t, 31), "Geometri");
  assert.ok(bransSecenekleri(formatBul("TYT")).some((s) => s.ders === "Geometri"));
});

test("eski 'Temel Matematik' soruları ve denemeleri yeni derslere geçer", () => {
  const soru = (id: string, numara: number) => ({
    id, pdfId: "p", formatId: "TYT", test: "Temel Matematik", ders: "Temel Matematik", numara,
    dogru: null, sayfa: 1, kutu: { x: 0, y: 0, w: 1, h: 1 }, noKutu: null, grupId: null, kullanim: 0, surum: 1,
  });
  const fiz = { ...soru("f", 1), test: "Fen Bilimleri", ders: "Fizik" };
  const deneme = {
    id: "d", ad: "x", formatId: "TYT", ceza: 0.25, sikSayisi: 5 as const, olusturma: 1, yayin: null,
    oturumlar: [{ ad: "TYT", sureDakika: 165, testler: [{ ad: "Temel Matematik", dersler: [{ ad: "Temel Matematik", adet: 40 }] }] }],
    secim: { "Temel Matematik|Temel Matematik": ["a", "b"] },
  };
  const r = dersGecisi([soru("a", 5), soru("b", 35), fiz] as unknown as HavuzSoru[], [deneme] as unknown as DenemeTaslak[]);
  assert.equal(r.degisti, true);
  assert.deepEqual(r.sorular.map((s) => s.ders), ["Matematik", "Geometri", "Fizik"]);
  const d = r.denemeler[0];
  assert.deepEqual(d.oturumlar[0].testler[0].dersler, [{ ad: "Matematik", adet: 30 }, { ad: "Geometri", adet: 10 }]);
  assert.deepEqual(d.secim, { "Temel Matematik|Matematik": ["a"], "Temel Matematik|Geometri": ["b"] });
  const ikinci = dersGecisi(r.sorular, r.denemeler);
  assert.equal(ikinci.degisti, false);
});
