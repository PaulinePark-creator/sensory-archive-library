/* 컬렉션 로드맵: LIGHT 01은 열림, 나머지는 예고. 예고 단어는 대표 이미지 없이 카드만 둔다. */
window.COLLECTIONS = [
  {id: 'light', color: '#E0643A', ink: '#ffffff', no: '01', name: 'Light', ko: '빛', status: 'open', tint: ['#efe6d8', '#f6f1ea']},
  {id: 'water', color: '#3F6E78', ink: '#ffffff', no: '02', name: 'Water', ko: '물', status: 'next', tint: ['#d3dee6', '#eef2f4'],
    words: [
      ['wa-01', '水鏡', 'mizukagami', 'ja', '잔잔한 수면에 하늘과 풍경이 거울처럼 비치는 모습'],
      ['wa-02', '물안개', 'mulangae', 'ko', '강이나 호수 위로 피어오르는 엷은 안개'],
      ['wa-03', '여울', 'yeoul', 'ko', '바닥이 얕아 물살이 빠르게 흐르며 부서지는 곳'],
      ['wa-04', 'clapotis', 'clapotis', 'fr', '벽에 부딪혀 되돌아온 물결이 겹쳐 제자리에서 솟구치는 물결'],
      ['wa-05', 'seiche', 'seiche', 'fr', '호수나 만의 수면 전체가 천천히 오르내리며 출렁이는 현상'],
      ['wa-06', 'pororoca', 'pororoca', 'pt', '밀물이 아마존강을 거슬러 오르며 만드는 거대한 물결']]},
  {id: 'rain', color: '#66727F', ink: '#ffffff', no: '03', name: 'Rain', ko: '비', status: 'soon', tint: ['#d6d9dc', '#eff0f0'],
    words: [
      ['ra-01', '여우비', 'yeoubi', 'ko', '해가 난 채로 잠깐 내리는 비'],
      ['ra-02', '時雨', 'shigure', 'ja', '늦가을과 초겨울에 내렸다 그쳤다 하는 비'],
      ['ra-03', '五月雨', 'samidare', 'ja', '초여름 장마철에 길게 이어지는 비'],
      ['ra-04', 'Platzregen', 'platzregen', 'de', '갑자기 굵은 빗방울로 쏟아지는 비'],
      ['ra-05', 'sirimiri', 'sirimiri', 'es', '안개처럼 가늘고 끊임없이 내리는 비'],
      ['ra-06', 'petrichor', 'petrichor', 'en', '마른 땅에 비가 처음 떨어질 때 올라오는 흙냄새']]},
  {id: 'winter', color: '#A9BFC9', ink: '#1c1c1a', no: '04', name: 'Winter', ko: '겨울', status: 'soon', tint: ['#e4ebf1', '#fbfcfd'],
    words: [
      ['wi-01', '風花', 'kazahana', 'ja', '맑은 하늘에서 바람에 실려 흩날리는 눈송이'],
      ['wi-02', '상고대', 'sanggodae', 'ko', '나뭇가지에 서리가 얼어붙어 눈꽃처럼 핀 것'],
      ['wi-03', 'kaamos', 'kaamos', 'fi', '해가 지평선 위로 떠오르지 않는 극지의 겨울'],
      ['wi-04', 'заструги', 'zastrugi', 'ru', '바람이 눈 표면을 깎아 만든 물결 모양의 이랑'],
      ['wi-05', 'gluggaveður', 'gluggaveður', 'is', '창 안에서 볼 때만 좋은, 밖은 매섭게 추운 날씨']]},
  {id: 'wind', color: '#76824F', ink: '#ffffff', no: '05', name: 'Wind', ko: '바람', status: 'soon', tint: ['#dde5da', '#f1f4ef'],
    words: [
      ['wd-01', '산들바람', 'sandeulbaram', 'ko', '시원하고 가볍게 불어오는 바람'],
      ['wd-02', '木枯らし', 'kogarashi', 'ja', '늦가을 나뭇잎을 떨어뜨리는 차고 센 바람'],
      ['wd-03', '薫風', 'kunpū', 'ja', '초여름 신록의 향기를 실어 오는 바람'],
      ['wd-04', 'Föhn', 'föhn', 'de', '산을 넘어 내려오며 따뜻하고 건조해진 바람'],
      ['wd-05', 'mistral', 'mistral', 'fr', '론 계곡을 따라 지중해로 내리 부는 차고 맑은 북풍'],
      ['wd-06', 'scirocco', 'scirocco', 'it', '사하라에서 지중해를 건너오는 뜨겁고 습한 남동풍']]},
  {id: 'sound', color: '#2A2229', ink: '#ffffff', no: '06', name: 'Sound', ko: '소리', status: 'soon', tint: ['#e2dee9', '#f3f1f6'],
    words: [
      ['so-01', '木霊', 'kodama', 'ja', '산과 골짜기에서 되울려 오는 소리, 메아리'],
      ['so-02', '蝉時雨', 'semishigure', 'ja', '매미 울음이 소나기처럼 한꺼번에 쏟아지는 소리'],
      ['so-03', '松籟', 'shōrai', 'ja', '소나무 가지 사이를 지나는 바람 소리'],
      ['so-04', 'gökotta', 'gökotta', 'sv', '새소리를 들으러 이른 새벽 밖에 나가는 일'],
      ['so-05', 'psithurism', 'psithurism', 'en', '나뭇잎 사이로 바람이 지나며 내는 속삭임 같은 소리']]},
  {id: 'earth', color: '#5A1E22', ink: '#ffffff', no: '07', name: 'Earth & Air', ko: '땅과 공기', status: 'soon', tint: ['#e8dfd1', '#f4f0e8'],
    words: [
      ['ea-01', '아지랑이', 'ajirangi', 'ko', '봄볕에 달아오른 땅 위로 공기가 아른거리는 현상'],
      ['ea-02', '운해', 'unhae', 'ko', '높은 곳에서 내려다본, 바다처럼 깔린 구름'],
      ['ea-03', '森林浴', 'shinrin-yoku', 'ja', '숲에 머물며 나무의 공기를 온몸으로 쐬는 일'],
      ['ea-04', 'Waldeinsamkeit', 'waldeinsamkeit', 'de', '숲속에 홀로 있을 때의 고요하고 깊은 느낌'],
      ['ea-05', 'fata morgana', 'fata morgana', 'it', '수평선 위로 사물이 떠오르거나 겹쳐 보이는 신기루']]}
];
