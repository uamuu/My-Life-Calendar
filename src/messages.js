// Combine complete thoughts and prompts with coprime cycles so that
// consecutive dates change both sides. 366 slots cover a leap year.
const thoughts = `ไม่ต้องเก่งตั้งแต่วันแรก|You can learn as you go.
สิ่งที่เคยยากกำลังค่อย ๆ คุ้นมือ|Hard things grow familiar with practice.
งานชิ้นเล็กก็พาคุณไปข้างหน้า|Small tasks move you forward.
คำถามของคุณมีค่า|Your questions matter.
วันนี้คุณเริ่มต้นใหม่ได้|You can begin again today.
คุณพักได้ก่อนจะเหนื่อยจนหมดแรง|Rest before you run out of energy.
ความผิดพลาดครั้งเดียวไม่ได้บอกทุกอย่างเกี่ยวกับคุณ|One mistake cannot define you.
ไม่เป็นไรถ้าต้องขอให้ใครอธิบายอีกครั้ง|You can ask for another explanation.
การฟังอย่างตั้งใจก็เป็นทักษะที่สำคัญ|Listening closely is a skill.
คุณมีเวลาค้นหาวิธีที่เหมาะกับตัวเอง|There is time to find your own way.
วันนี้ทำเท่าที่ไหวก็พอ|Do what you have the energy for today.
ความกล้าที่จะลองนับเป็นความสำเร็จอย่างหนึ่ง|It takes courage to try.
ให้ตัวเองได้ภูมิใจในงานที่ไม่มีใครเห็น|Be proud of the work no one sees.
คนที่เก่งวันนี้ก็เคยฝึกเหมือนกัน|Every expert had a first day.
บางวันแค่ผ่านช่วงเช้าไปได้ก็เก่งมากแล้ว|Some mornings are an achievement in themselves.
คุณมีสิทธิ์เปลี่ยนใจเมื่อได้เรียนรู้มากขึ้น|New knowledge can change your mind.
การให้เวลากับตัวเองมีความหมาย|Time for yourself matters.
ยังมีเรื่องดี ๆ ให้ค้นพบระหว่างทาง|There are good things left to discover.
ความพยายามของคุณมีความหมายแม้ผลยังไม่ชัด|Effort matters before results appear.
คุณไม่ต้องรีบตามจังหวะของใคร|You can move at your own pace.
งานที่ทำซ้ำกำลังสร้างความชำนาญ|Repetition builds skill.
ใจดีกับตัวเองได้เหมือนที่ใจดีกับเพื่อน|Offer yourself the kindness you give a friend.
ก้าวที่ช้าก็ยังเป็นก้าวของคุณ|A slow step is still yours.
การรู้ว่าอะไรไม่เหมาะกับเราก็เป็นบทเรียน|Knowing what does not fit is useful too.
ทุกครั้งที่กลับมาลอง คุณได้เริ่มอีกก้าว|Each return is another step.
ความเงียบสักครู่ช่วยให้เราได้ยินใจตัวเอง|Quiet moments make room for your own thoughts.
การขอความช่วยเหลือเป็นส่วนหนึ่งของการทำงานร่วมกัน|Asking for help is part of teamwork.
คุณไม่ต้องรู้ทุกคำตอบในวันนี้|You do not need every answer today.
ความสำเร็จของคนอื่นไม่ลดคุณค่าของคุณ|Someone else’s success leaves yours intact.
ความรู้สึกวันนี้เปลี่ยนแปลงได้เสมอ|Feelings can change.
ลองปล่อยให้ตัวเองเป็นมือใหม่ได้เต็มที่|Give yourself permission to be a beginner.
พื้นที่เล็ก ๆ สำหรับความสุขก็สำคัญ|A little room for joy matters.
วันธรรมดาก็มีเรื่องให้เก็บไว้จำ|Ordinary days hold memories too.
ไม่จำเป็นต้องทำทุกอย่างพร้อมกัน|One thing at a time is enough.
ความตั้งใจที่คุณใส่ลงไปมีคุณค่า|The care you put in counts.
บางครั้งการหยุดคิดคือสิ่งที่งานต้องการ|Sometimes a task needs a pause.
คุณค่อย ๆ สร้างความมั่นใจได้จากการลงมือ|Confidence grows through practice.
การเปลี่ยนแผนไม่ได้ลบสิ่งที่เรียนรู้ไปแล้ว|Changing plans keeps the lessons you learned.
วันนี้ยังมีเวลาสำหรับสิ่งที่คุณรัก|There is room today for something you love.
คุณเติบโตได้แม้ในวันที่ไม่มั่นใจ|You can grow while feeling unsure.
วันหนึ่งเรื่องที่กำลังกังวลอาจกลายเป็นประสบการณ์ที่เล่าได้|Today’s worry may become a story you share.
งานรอบแรกไม่ต้องสมบูรณ์แบบ|A first draft can be rough.
คุณมีสิทธิ์บอกว่าต้องการเวลาเพิ่ม|It is okay to ask for more time.
ความฝันใหญ่เริ่มจากช่วงเวลาสั้น ๆ ได้|Big dreams can start in spare moments.
ขอบเขตที่ชัดเจนช่วยให้ดูแลตัวเองได้ดีขึ้น|Clear boundaries leave space for care.
คุณให้ความสำคัญกับตัวเองได้ด้วย|Your needs deserve attention too.
บางวันคำว่าเสร็จแล้วก็เพียงพอ|Some days done is enough.
ความอยากรู้อยากเห็นพาเราไปพบสิ่งใหม่|Curiosity opens new possibilities.
การยอมรับว่ายังไม่เข้าใจต้องใช้ความกล้า|It takes courage to say you are unsure.
บทเรียนวันนี้อาจเป็นประโยชน์กับใครสักคนในวันหน้า|What you learn today may help someone later.
คุณมีสิทธิ์ดีใจกับชัยชนะเล็ก ๆ|Small wins are worth celebrating.
ความเหนื่อยไม่ได้ลบความตั้งใจของคุณ|Tiredness does not erase dedication.
คุณค่อย ๆ คลายเรื่องที่พันกันได้ทีละเรื่อง|You can untangle one thing at a time.
ความสุขไม่จำเป็นต้องรอถึงวันฝึกงานจบ|Joy can arrive before the finish line.
วันที่ไม่เป็นไปตามแผนก็ยังมีคุณค่า|An unexpected day can still matter.
สิ่งที่เริ่มไว้เมื่อวานยังกลับมาทำต่อได้|You can pick up where you left off.
คุณมีสิทธิ์ใช้เวลาเรียนรู้ในแบบของคุณ|Learning on your own terms is valid.
การได้รู้จักตัวเองมากขึ้นคือความก้าวหน้า|Knowing yourself better is progress.
ความภูมิใจเริ่มได้ตั้งแต่ลงมือครั้งแรก|Pride can begin with the first attempt.
คุณมีคุณค่าแม้ในวันที่ไม่ได้ทำงาน|Your worth continues on days off.
ไม่ว่าวันนี้จะเป็นอย่างไร พรุ่งนี้ยังมีโอกาสใหม่|Tomorrow brings another chance.`
  .split("\n")
  .map((s) => s.split("|"));
const prompts =
  `วันนี้ ลองให้เวลากับสิ่งเล็ก ๆ ที่เลือกเอง|เลือกทำสิ่งที่ชอบสักห้านาที|Make a little time for yourself.|Spend five minutes doing something you enjoy.
ให้ตัวเองได้หยุดหายใจบ้างนะ|วางไหล่ลง จิบน้ำ แล้วมองไกล ๆ|Take a moment to breathe.|Relax your shoulders, drink water and look into the distance.
เก็บเรื่องดี ๆ ของวันนี้ไว้สักเรื่องนะ|เขียนหนึ่งประโยคถึงช่วงเวลาที่อยากจำ|Keep one good moment from today.|Write one sentence about a moment to remember.
เผื่อที่ว่างให้ใจได้พักด้วยนะ|ปิดเสียงแจ้งเตือนสักสิบนาทีตอนพัก|Make space for a little quiet.|Silence notifications for ten minutes during a break.
อย่าลืมขอบคุณตัวเองด้วยนะ|บอกตัวเองหนึ่งเรื่องที่ทำได้ดีในวันนี้|Give yourself some credit.|Name one thing you handled well today.
ค่อย ๆ เลือกก้าวต่อไปได้เลย|เขียนสิ่งเล็กที่สุดที่อยากทำต่อหนึ่งอย่าง|Choose your next step gently.|Write down one small thing to do next.`
    .split("\n")
    .map((s) => s.split("|"));
export function noteFor(date) {
  const n = Math.floor(Date.parse(date) / 86400000);
  const [th, en] = thoughts[n % thoughts.length];
  const [tail, task, end, action] = prompts[n % prompts.length];
  return [th + " " + tail, task, en + " " + end, action];
}
