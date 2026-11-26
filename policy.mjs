// 메타 광고 정책 보조 점검. 확정 판정이 아니라 사람이 한 번 더 보게 하는 경고입니다.
export const RULES = [
  { id: "전후비교", level: "error", why: "전후 비교(변신, 감량 사진 식 표현)", re: /전후|비포|애프터|before|after|\d+\s?(kg|킬로)\s?(감량|빠)|(이렇게|이만큼)\s?달라졌/i },
  { id: "개인특성단정", level: "error", why: "개인 특성(재정, 건강, 외모, 심리 상태)을 단정하거나 암시", re: /(당신|너|고객님|회원님)(은|는|의|이|도)?\s?.{0,12}(빚|파산|우울|불안|탈모|비만|뚱뚱|외로|이혼|암|질병|가난|신용불량)/ },
  { id: "결과약속", level: "error", why: "결과, 수익, 효과를 약속", re: /보장|무조건|100\s?%|확실히|반드시\s?(성공|벌|된|늘)|월\s?\d[\d,]*\s?만\s?원|수익\s?인증|\d+\s?배\s?(증가|상승|늘)|실패\s?없|누구나\s?성공/ },
  { id: "과장최상급", level: "warn", why: "근거 없는 최상급", re: /(세계|국내|업계)\s?(최고|1위|최초)|역대급|완벽한?\s?해결/ },
  { id: "긴급압박", level: "warn", why: "과한 긴급 압박(마감일 같은 사실 표기는 괜찮음)", re: /지금\s?아니면|마지막\s?기회|놓치면\s?후회|오늘만/ },
];
export function checkPolicy(text) {
  const hits = [];
  for (const r of RULES) { const m = text.match(r.re); if (m) hits.push({ id: r.id, level: r.level, why: r.why, match: m[0] }); }
  return hits;
}
