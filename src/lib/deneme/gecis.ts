/**
 * Format değişince havuzu uyumlu tutar. Örn. TYT "Temel Matematik" artık
 * Matematik (1–30) + Geometri (31–40): eski "Temel Matematik" dersli sorular
 * numaralarına göre yeni derse geçer, kayıtlı denemelerin ders dağılımı ve
 * seçimleri de yeni derslere bölünür.
 */

import { oranlaDagit } from "./brans.ts";
import { formatBul, numaradanDers, tumTestler, type FormatTest } from "./format.ts";
import type { DenemeTaslak, HavuzSoru } from "./havuz.ts";

function formatTesti(formatId: string, testAd: string): FormatTest | undefined {
  return tumTestler(formatBul(formatId)).find((t) => t.ad === testAd);
}

export function dersGecisi(
  sorular: HavuzSoru[],
  denemeler: DenemeTaslak[]
): { sorular: HavuzSoru[]; denemeler: DenemeTaslak[]; degisti: boolean } {
  let degisti = false;
  const yeniSorular = sorular.map((s) => {
    const t = formatTesti(s.formatId, s.test);
    if (!t || t.dersler.some((d) => d.ad === s.ders)) return s;
    degisti = true;
    return { ...s, ders: numaradanDers(t, s.numara) };
  });
  const dersHarita = new Map(yeniSorular.map((s) => [s.id, s.ders]));

  const yeniDenemeler = denemeler.map((d) => {
    let bu = false;
    const secim = { ...d.secim };
    const oturumlar = d.oturumlar.map((o) => ({
      ...o,
      testler: o.testler.map((t) => {
        const ft = formatTesti(d.formatId, t.ad);
        if (!ft || ft.dersler.length < 2) return t;
        const gecerli = new Set(ft.dersler.map((x) => x.ad));
        const eski = t.dersler.filter((x) => !gecerli.has(x.ad));
        if (!eski.length) return t;
        bu = true;
        // Eski dersin adedini yeni derslere oranla dağıt, eski seçimleri sorunun yeni dersine taşı.
        const kalan = t.dersler.filter((x) => gecerli.has(x.ad));
        const ek = oranlaDagit(
          ft.dersler.filter((x) => !kalan.some((k) => k.ad === x.ad)),
          eski.reduce((a, x) => a + x.adet, 0)
        );
        const dersler = ft.dersler
          .map((x) => ({
            ad: x.ad,
            adet: (kalan.find((k) => k.ad === x.ad)?.adet ?? 0) + (ek.find((e) => e.ad === x.ad)?.adet ?? 0),
          }))
          .filter((x) => x.adet > 0 || kalan.some((k) => k.ad === x.ad));
        for (const x of eski) {
          const anahtar = `${t.ad}|${x.ad}`;
          for (const id of secim[anahtar] ?? []) {
            const yeni = `${t.ad}|${dersHarita.get(id) ?? dersler[0]?.ad ?? x.ad}`;
            secim[yeni] = [...(secim[yeni] ?? []), id];
          }
          delete secim[anahtar];
        }
        return { ...t, dersler };
      }),
    }));
    if (!bu) return d;
    degisti = true;
    return { ...d, oturumlar, secim };
  });
  return { sorular: yeniSorular, denemeler: yeniDenemeler, degisti };
}
