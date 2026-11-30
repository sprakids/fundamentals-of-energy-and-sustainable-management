const energyStudyRecordKey = 'energy-sustainable-management-cards-v1';

(() => {
  'use strict';
  const actions = document.getElementById('record-actions');
  if (!actions) return;
  const downloadButton = document.getElementById('export-records');
  const deleteButton = document.getElementById('delete-records');
  const status = document.getElementById('record-status');

  function readRecord() {
    try {
      const record = localStorage.getItem(energyStudyRecordKey);
      downloadButton.disabled = deleteButton.disabled = record === null;
      status.textContent = record === null ? '현재 이 브라우저에 저장된 학습 기록이 없습니다.' : '';
      return record;
    } catch {
      downloadButton.disabled = deleteButton.disabled = true;
      status.textContent = '브라우저에서 사이트 저장소 접근을 허용해야 기록을 관리할 수 있습니다.';
      return null;
    }
  }

  downloadButton.addEventListener('click', () => {
    const record = readRecord();
    if (record === null) return;
    const url = URL.createObjectURL(new Blob([record], {type:'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = '에너지-학습기록.json';
    actions.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  });

  deleteButton.addEventListener('click', () => {
    if (readRecord() === null) return;
    if (!window.confirm('이 브라우저의 모든 답안, 진도와 오답노트를 삭제할까요? 삭제한 기록은 복구할 수 없습니다. 화면 모드 설정은 유지됩니다.')) return;
    try {
      localStorage.removeItem(energyStudyRecordKey);
      readRecord();
      status.textContent = '이 브라우저의 답안, 진도와 오답노트를 삭제했습니다.';
    } catch {
      status.textContent = '기록을 삭제하지 못했습니다. 브라우저의 사이트 데이터 설정을 확인해 주세요.';
    }
  });

  actions.hidden = false;
  readRecord();
  window.addEventListener('pageshow', event => { if (event.persisted) readRecord(); });
  window.addEventListener('storage', event => {
    if (event.key === energyStudyRecordKey || event.key === null) readRecord();
  });
})();
