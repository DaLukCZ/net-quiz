// Spuštění appky. Jednotlivé pohledy jsou v js/views/, data v js/subjects.js.
document.addEventListener('DOMContentLoaded', async () => {
  const U = App.Utils;

  App.State.init();
  App.Views.Settings.applyDarkMode();
  App.Router.init();

  // Pohledy se zaregistrují dřív, než se načtou data, aby nepřišly o první onChange.
  [
    App.Views.Dashboard, App.Views.Subjects, App.Views.QuizSetup, App.Views.Quiz, App.Views.Results,
    App.Views.Adaptive, App.Views.Browse, App.Views.Settings, App.Views.Materials, App.Stats, App.Editor,
    App.LeakedFilter,
    App.Features, App.Views.ACDrill, App.Views.ACGates, App.Views.ACLearn, App.Views.ACExam,
  ].forEach(view => view.init());

  App.Subjects.onChange(subject => {
    const title = subject?.data.meta.title;
    document.title = title ? `${title} - NetQuiz` : 'NetQuiz';
    U.setText('subjectTitle', title || 'Žádný předmět');
    U.setText('subjectMeta', subject
      ? `${U.questionsCount(subject.data.questions.length)} · ${U.categoriesCount(subject.data.categories.length)}`
      : '');
  });

  _initSidebar();
  _initImageZoom();

  await App.Subjects.init();
  App.Router.navigate('subjects');

  // Na počítači je menu vedle obsahu, na mobilu se vysouvá přes něj.
  function _initSidebar() {
    const desktop = window.matchMedia('(min-width: 768px)');
    const setOpen = open => {
      U.show('sidebar', open);
      U.show('sidebarBackdrop', open && !desktop.matches);
      U.el('mainContent').classList.toggle('ml-60', open && desktop.matches);
    };
    const isOpen = () => !U.el('sidebar').classList.contains('hidden');

    setOpen(desktop.matches);
    desktop.addEventListener('change', () => setOpen(desktop.matches));
    U.el('sidebarToggle').addEventListener('click', () => setOpen(!isOpen()));
    U.el('sidebarBackdrop').addEventListener('click', () => setOpen(false));
    U.el('sidebar').addEventListener('click', e => {
      if (e.target.closest('[data-view], [data-subject]') && !desktop.matches) setOpen(false);
    });
  }

  function _initImageZoom() {
    const target = U.el('imgZoomTarget');
    document.addEventListener('mouseover', e => {
      const img = e.target.closest('.quiz-img');
      if (!img) return;
      target.src = img.src;
      U.show('imgZoomOverlay', true);
    });
    document.addEventListener('mouseout', e => {
      if (e.target.closest('.quiz-img')) U.show('imgZoomOverlay', false);
    });
  }
});
