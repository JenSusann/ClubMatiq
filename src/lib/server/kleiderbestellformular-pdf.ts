import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from 'pdf-lib';
import type { FormularVorlage } from './kleiderbestellformular';
import type { Ausstellerdaten } from './vereinseinstellungen';
import { zeichneVereinsprofil } from './pdf-vereinsprofil';

export type DruckPosition = { name: string; hinweis: string; obligatorisch: boolean; groessen: { name: string; preis: string }[] };
export type DruckFormular = { vorlage: FormularVorlage; revision: number; aussteller: Ausstellerdaten; abschnitte: { titel: string; positionen: DruckPosition[] }[]; mitglied?: string; riegen?: string; erstbezug?: string };
const text = (wert: unknown) => String(wert ?? '').replace(/[\u2013\u2014]/g, '-').replace(/[^\x20-\x7e\u00a0-\u00ff]/g, ' ');
export async function erstelleBestellformularPdf(daten: DruckFormular): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(text(daten.vorlage.titel));
  pdf.setCreator('ClubMatiq');
  const normal = await pdf.embedFont(StandardFonts.Helvetica), fett = await pdf.embedFont(StandardFonts.HelveticaBold);
  const farbe = rgb(.1,.2,.36), linie = rgb(.7,.74,.8);
  const rand = 42, breite = 595.28, hoehe = 841.89;
  let seite: PDFPage, y = 0;
  function schreiben(wert: string, x: number, yy: number, font: PDFFont = normal, size = 10) {
    seite.drawText(text(wert), { x, y: yy, font, size, color: farbe });
  }
  function neueSeite() {
    seite = pdf.addPage([breite, hoehe]); y = hoehe - 45;
    schreiben('ClubMatiq | Kleiderbestellung | Revision ' + daten.revision, rand, y, fett, 9);
    y -= 25;
  }
  function platz(h: number) { if (y - h < 55) neueSeite(); }
  function absatz(wert: string, font = normal, size = 10) {
    let rest = text(wert);
    while (rest.length) {
      let lo = 1, hi = rest.length;
      while (lo < hi) {
        const mitte = Math.ceil((lo + hi) / 2);
        if (font.widthOfTextAtSize(rest.slice(0,mitte),size) <= breite - 2*rand) lo = mitte;
        else hi = mitte - 1;
      }
      let n = lo;
      if (n < rest.length) { const leer = rest.lastIndexOf(' ', n); if (leer > 0) n = leer; }
      platz(size+5); schreiben(rest.slice(0,n),rand,y,font,size); y -= size+5; rest = rest.slice(n).trimStart();
    }
    y -= 5;
  }
  function feld(label: string) {
    platz(30); schreiben(label,rand,y,fett); seite.drawLine({start:{x:rand+120,y:y-2},end:{x:breite-rand,y:y-2},thickness:.6,color:linie}); y-=30;
  }
  neueSeite();
  y = await zeichneVereinsprofil(pdf, seite!, daten.aussteller, normal, fett, rand, y, breite-2*rand, text);
  absatz(daten.vorlage.titel,fett,20);
  if (daten.vorlage.aktion) absatz(daten.vorlage.aktion,fett,12);
  if (daten.mitglied) absatz('Mitglied: '+daten.mitglied); else feld('Name / Vorname');
  if (daten.mitglied) absatz('Riege: '+(daten.riegen || 'Keine Zuordnung')); else feld('Riege');
  if (daten.vorlage.bestellfrist) absatz('Bestellfrist: '+daten.vorlage.bestellfrist,fett);
  if (daten.vorlage.hinweise) absatz(daten.vorlage.hinweise);
  for (const abschnitt of daten.abschnitte) {
    platz(75); absatz(abschnitt.titel,fett,14);
    for (const p of abschnitt.positionen) {
      platz(85); absatz(p.name+(p.obligatorisch?' (obligatorisch)':''),fett,11);
      if (p.hinweis) absatz(p.hinweis);
      for (let i=0;i<p.groessen.length;i+=4) {
        if (y-65<55) { neueSeite(); absatz(abschnitt.titel,fett,14); absatz(p.name+' (Fortsetzung)',fett,11); }
        const gruppe=p.groessen.slice(i,i+4);
        const w=(breite-2*rand)/4;
        gruppe.forEach((g,j)=>{
          const x=rand+j*w;
          seite.drawRectangle({x,y:y-52,width:w,height:60,borderColor:linie,borderWidth:.6});
          const kurz=(s:string)=>{const t=text(s);let lo=0,hi=t.length;while(lo<hi){const m=Math.ceil((lo+hi)/2);if(normal.widthOfTextAtSize(t.slice(0,m),9)<=w-12)lo=m;else hi=m-1;}return t.slice(0,lo);};
          schreiben(kurz(g.name),x+6,y-5,fett,9);
          schreiben(kurz(g.preis),x+6,y-19,normal,9);
          seite.drawRectangle({x:x+6,y:y-39,width:10,height:10,borderColor:linie,borderWidth:.7});
          schreiben('Menge: ____',x+23,y-38,normal,9);
        });
        y-=65;
      }
    }
  }
  const f=daten.vorlage.felder;
  if(f.erstbezug) absatz('Erstbezug: '+(daten.erstbezug || 'Anspruch wird durch den Verein geprüft.'));
  if(f.gesamtbetrag) feld('Gesamtbetrag CHF');
  if(f.bemerkungen) { feld('Bemerkungen'); feld(''); }
  const z=daten.vorlage.zahlung;
  if(z && (z.empfaenger || z.iban || z.zweck || z.frist)) {
    platz(60); absatz('Zahlungsinformationen',fett,12);
    if(z.empfaenger) absatz('Empfänger: '+z.empfaenger);
    if(z.iban) absatz('IBAN: '+z.iban.replace(/(.{4})(?=.)/g,'$1 '));
    if(z.zweck) absatz('Zahlungszweck: '+z.zweck);
    if(z.frist) absatz('Zahlungsfrist: '+z.frist);
  }
  if(daten.vorlage.twintQr) {
    const bild=await pdf.embedPng(daten.vorlage.twintQr);
    const mass=bild.scaleToFit(150,150);
    platz(mass.height+40);
    absatz('TWINT-Zahlung',fett,12);
    seite!.drawImage(bild,{x:rand,y:y-mass.height,width:mass.width,height:mass.height});
    y-=mass.height+15;
  }
  if(daten.vorlage.zahlungshinweise) absatz(daten.vorlage.zahlungshinweise);
  if(f.datum) feld('Datum');
  if(f.unterschrift) feld('Unterschrift');
  const pages=pdf.getPages();
  pages.forEach((p,i)=>p.drawText('Seite '+(i+1)+' / '+pages.length,{x:breite-rand-70,y:28,font:normal,size:9,color:farbe}));
  return pdf.save();
}
