/*
 * 진희의 대시보드 설정.
 * 구조는 AI빌더스랩 수강생 참고용 레퍼런스
 * https://github.com/aihubos/dashboard-reference 를 바탕으로 했어요.
 * modules 순서 = 화면 순서. on:false 면 숨김. size: 'half' | 'full'
 * version 을 올리면 이미 연 브라우저에도 새 배치가 적용돼요. 입력 데이터는 유지돼요.
 */
window.DASHBOARD_CONFIG = {
  version: 1,
  title: '진희의 대시보드 · 쇼츠 교육·채널 운영',
  siteName: '진희의 대시보드',
  tagline: '쇼츠 교육 · 채널 운영',
  profile: { name: '진희', role: '쇼츠 교육 · 채널 운영' },
  intro: '<b>(예시)</b>가 붙은 숫자·이름·메모는 가짜 데이터예요. <b>예시 데이터 지우기</b>로 지울 수 있어요. 교육 일정(유튜브 쇼핑 쇼츠 1기)은 실제 수업 정보예요. 직접 입력한 내용은 <b>이 브라우저(localStorage)에만</b> 저장되고 서버로 전송되지 않아요. 다른 기기에서는 상단 <b>백업</b> JSON을 쓰세요. 계좌번호는 적지 마세요.',
  modules: [
    { id: 'channels', on: true, size: 'full' },
    { id: 'pipeline', on: true, size: 'half' },
    { id: 'education', on: true, size: 'half' },
    { id: 'students', on: true, size: 'full' },
    { id: 'clock', on: true, size: 'half' },
    { id: 'weather', on: true, size: 'full', settings: { place: 'dongtan' } },
    { id: 'routine', on: true, size: 'half' },
    { id: 'todo', on: true, size: 'half' },
    { id: 'calendar', on: true, size: 'full' },
    { id: 'meetings', on: true, size: 'half' },
    { id: 'kpi', on: true, size: 'half' },
    { id: 'projects', on: true, size: 'full' },
    { id: 'news', on: true, size: 'half', settings: { category: 'general', feed: 'all', count: 6 } },
    { id: 'memo', on: true, size: 'half' },
    { id: 'links', on: true, size: 'half' },
    { id: 'expenses', on: true, size: 'half' },
    { id: 'pomodoro', on: true, size: 'half' }
  ]
};
