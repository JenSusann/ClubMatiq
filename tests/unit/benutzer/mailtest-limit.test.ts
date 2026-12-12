import { expect,it,vi } from 'vitest';
const m=vi.hoisted(()=>({updateOne:vi.fn()}));
vi.mock('../../../src/lib/server/mongodb',()=>({db:{collection:()=>({updateOne:m.updateOne})}}));
import { reserviereMailtest } from '../../../src/lib/server/mailtest-limit';
it.each([0,1])('reserviert Testversand atomar pro Verein (%s)',async matchedCount=>{
 m.updateOne.mockResolvedValueOnce({matchedCount});
 expect(await reserviereMailtest('123456789012345678901234')).toBe(matchedCount===1);
 const [filter,update]=m.updateOne.mock.calls.at(-1)!;
 expect(filter._id.toString()).toBe('123456789012345678901234');
 expect(update.$set.mailtestNaechsterVersuch.getTime()-filter.$or[1].mailtestNaechsterVersuch.$lte.getTime()).toBe(60000);
});
