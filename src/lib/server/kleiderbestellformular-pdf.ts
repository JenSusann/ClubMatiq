import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from 'pdf-lib';
import type { FormularVorlage } from './kleiderbestellformular';
import type { Ausstellerdaten } from './vereinseinstellungen';
import { zeichneVereinsprofil } from './pdf-vereinsprofil';

export type DruckPosition = { name: string; hinweis: string; obligatorisch: boolean; groessen: { name: string; preis: string }[] };
export type DruckFormular = { vorlage: FormularVorlage; revision: number; aussteller: Ausstellerdaten; abschnitte: { titel: string; auswahloptionen?: string[]; positionen: DruckPosition[] }[]; mitglied?: string; riegenOptionen?: string[]; riegen?: string; erstbezug?: string };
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
  function auswahlfeld(label:string) {
    platz(18); seite.drawRectangle({x:rand,y:y-1,width:8,height:8,borderColor:linie,borderWidth:.7});
    schreiben(label,rand+13,y,normal,9); y-=15;
  }
  neueSeite();
  y = await zeichneVereinsprofil(pdf, seite!, daten.aussteller, normal, fett, rand, y, breite-2*rand, text, true);
  absatz([daten.vorlage.titel,daten.vorlage.aktion].filter(Boolean).join(' | '),fett,14);
  if (daten.mitglied) absatz('Mitglied: '+daten.mitglied); else feld('Name / Vorname');
  if (daten.mitglied) absatz('Riege: '+(daten.riegen || 'Keine Zuordnung')); else if(daten.riegenOptionen?.length) {
    const x0=rand+90, w=(breite-rand-x0)/3;
    for(let i=0;i<daten.riegenOptionen.length;i+=3) {
      platz(20);
      if(i===0) schreiben('Riege(n):',rand,y,fett);
      daten.riegenOptionen.slice(i,i+3).forEach((r,j)=>{
        const x=x0+j*w;
        seite.drawRectangle({x,y:y-1,width:8,height:8,borderColor:linie,borderWidth:.7});
        let t=text(r); while(t.length && normal.widthOfTextAtSize(t,9)>w-15)t=t.slice(0,-1);
        schreiben(t,x+13,y,normal,9);
      });
      y-=16;
    }
    y-=6;
  } else feld('Riege');
  if (daten.vorlage.bestellfrist) absatz('Bestellfrist: '+daten.vorlage.bestellfrist,fett);
  if (daten.vorlage.hinweise) absatz(daten.vorlage.hinweise);
  function balken(titel:string) {
    platz(32);
    seite.drawRectangle({x:rand,y:y-4,width:breite-2*rand,height:16,color:rgb(.86,.85,.78)});
    schreiben(titel,rand+4,y,fett,10); y-=22;
  }
  for (const abschnitt of daten.abschnitte) {
    if (!abschnitt.positionen.length) continue;
    balken(abschnitt.titel);
    for(const option of abschnitt.auswahloptionen ?? []) auswahlfeld(option);
    let vorher='';
    for (const p of abschnitt.positionen) {
      const teile=p.name.match(/^(.*) – (Kinder|Damen|Herren|Unisex)$/);
      const name=teile?.[1] ?? p.name, kategorie=teile?.[2] ?? '';
      const preise=new Set(p.groessen.map(g=>g.preis));
      const einheitlich=preise.size===1;
      const preis=einheitlich ? p.groessen[0]?.preis ?? '' : '';
      const links=rand+205, w=(breite-rand-links)/7;
      const kurz=(s:string,max:number)=>{let t=text(s);while(t.length && normal.widthOfTextAtSize(t,8)>max)t=t.slice(0,-1);return t;};
      for(let i=0;i<p.groessen.length;i+=7) {
        if(y-28<55){neueSeite();balken(abschnitt.titel+' (Fortsetzung)');vorher='';}
        if(i===0 || !vorher) {
          if(name!==vorher) schreiben(kurz(name+(p.obligatorisch?' *':''),105),rand,y,fett,8);
          schreiben(kurz([kategorie,preis].filter(Boolean).join(' '),96),rand+108,y,normal,8);
        }
        p.groessen.slice(i,i+7).forEach((g,j)=>{
          const x=links+j*w;
          seite.drawRectangle({x,y:y-1,width:7,height:7,borderColor:linie,borderWidth:.7});
          schreiben(kurz(g.name==='Standard'?'ja':g.name,w-10),x+10,y,normal,8);
          if(!einheitlich) schreiben(kurz(g.preis,w-2),x,y-10,normal,7);
        });
        y-=einheitlich?16:26;
        vorher=name;
      }
      if(p.hinweis) {
        const hinweis=p.hinweis.split(' | ').filter(h=>!/: Druckkosten CHF .*\\(separat ausgewiesen\\)$/.test(h)).join(' | ');
        if(hinweis) absatz(hinweis,normal,8);
      }
      y-=3;
    }
    y-=5;
  }
  const f=daten.vorlage.felder;
  if(f.erstbezug || f.bemerkungen || f.datum || f.unterschrift) balken('Administratives');
  if(f.erstbezug) absatz('Erstbezug: '+(daten.erstbezug || 'Anspruch wird durch den Verein geprüft.'));

  if(f.bemerkungen) { feld('Bemerkungen'); feld(''); }
  if(f.datum) feld('Datum');
  if(f.unterschrift) feld('Unterschrift');
  if(f.gesamtbetrag || daten.vorlage.zahlung || daten.vorlage.twintQr || daten.vorlage.zahlungshinweise) balken('Rechnung');
  if(f.gesamtbetrag) feld('Gesamtbetrag CHF');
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
  const pages=pdf.getPages();
  pages.forEach((p,i)=>p.drawText('Seite '+(i+1)+' / '+pages.length,{x:breite-rand-70,y:28,font:normal,size:9,color:farbe}));
  return pdf.save();
}
