const type = { activity: 'Іс-шара', visit: 'Кездесу', routine: 'Жеке жоспар' }
export function upcoming(model, key, esc) {
  const list = model.records
    .filter((r) => r.child === key && type[r.kind] && r.body.date >= model.today)
    .sort((a, b) => (a.body.date + a.body.clock).localeCompare(b.body.date + b.body.clock))
  return list.length
    ? '<section class="panel"><h2>Алдағы оқиғалар</h2>' +
        list
          .map(
            ({ body: d, kind }) =>
              '<div class="row"><strong>' +
              d.date +
              ' · ' +
              d.clock +
              '</strong><span>' +
              type[kind] +
              ' · ' +
              esc(d.title) +
              '</span></div>',
          )
          .join('') +
        '</section>'
    : ''
}
export function planning(model, c, esc) {
  const care = model.records.filter((r) => r.kind === 'care' && r.child === c.key)
  return (
    '<details class="panel"><summary>Күн үлгісі · 3 іс</summary><form data-extra="dayTemplate"><label>Күні<input name="date" type="date" min="' +
    model.today +
    '" value="' +
    model.today +
    '" required></label>' +
    ['Кітап оқу', 'Шығармашылық сағаты', 'Үстел ойыны']
      .map(
        (title, i) =>
          '<div class="dayPart"><label>Уақыты<input type="time" name="slot" value="' +
          ['10:00', '14:30', '17:00'][i] +
          '" required></label><label>Іс атауы<input name="activity" maxlength="100" required value="' +
          title +
          '"></label></div>',
      )
      .join('') +
    '<button class="primary">Күн жоспарын сақтау</button></form></details>' +
    '<details class="panel"><summary>Күтім картасы</summary>' +
    care.map((r) => '<p>' + esc(r.body.title) + ' · ' + esc(r.body.by) + '</p>').join('') +
    '<form data-extra="care"><label>Күтім ерекшеліктері мен байланыс<input name="title" required maxlength="180"></label><button>Қосу</button></form></details>' +
    '<details class="panel"><summary>Жоспар, іс-шара немесе кездесу</summary><form data-extra="program"><label>Түрі<select name="category"><option value="routine">Жеке жоспар</option><option value="activity">Топтық іс-шара</option><option value="visit">Жақынымен кездесу</option></select></label><label>Үлгі<select name="template"><option value="">Өзім жазамын</option><option>Таңғы жаттығу</option><option>Кітап оқу</option><option>Сурет сабағы</option><option>Отбасымен кездесу</option></select></label><label>Атауы<input name="title" maxlength="100" required></label><label>Күні<input type="date" name="date" required min="' +
    model.today +
    '" value="' +
    model.today +
    '"></label><label>Уақыты<input type="time" name="clock" value="10:00" required></label>' +
    model.children
      .map(
        (x) =>
          '<label class="check"><input type="checkbox" name="keys" value="' +
          x.key +
          '" ' +
          (x.key === c.key ? 'checked' : '') +
          '>' +
          x.name +
          '</label>',
      )
      .join('') +
    '<button class="primary">Жоспарға қосу</button></form></details>'
  )
}
export function ward(model, groups, moods, esc, button) {
  const records = model.records,
    people = model.children,
    active = records.filter((r) => r.kind === 'help' && r.body.state !== 2)
  const history = people
    .map((c) => {
      const notes = records.filter((r) => r.child === c.key && r.kind === 'mood').slice(0, 7)
      return (
        '<article class="entryRow"><b>' +
        c.name +
        '</b>' +
        (notes
          .map(
            (r) =>
              '<span>' +
              new Date(Date.parse(r.created) + 18000000).toISOString().slice(0, 16).replace('T', ' ') +
              ' · ' +
              moods[r.body.value] +
              '</span>',
          )
          .join('') || 'Көңіл күй жазбасы жоқ') +
        button('person', 'Картасын ашу', c.key) +
        '</article>'
      )
    })
    .join('')
  return (
    '<h1>' +
    groups[people[0].group] +
    '</h1><div class="choices stats">' +
    button('tab', '<strong>' + people.length + '</strong> Бала', 'children') +
    button('tab', '<strong>' + active.length + '</strong> Ашық өтініш', 'queue') +
    button(
      'tab',
      '<strong>' +
        records.filter((r) => r.kind === 'activity' && r.body.date === model.today).length +
        '</strong> Бүгінгі қатысу',
      'overview',
    ) +
    '</div><div class="columns"><div><section class="panel"><h2>Топ сызбасы</h2><div class="choices wardModes"><button data-cmd="layout" data-val="map" aria-pressed="true">Сызба</button><button data-cmd="layout" data-val="list" aria-pressed="false">Тізім</button></div><div class="beds">' +
    people
      .map((c, i) =>
        button(
          'person',
          '№ ' +
            (i + 1) +
            ' · ' +
            c.name +
            '<br><small>' +
            active.filter((r) => r.child === c.key).length +
            ' өтініш</small>',
          c.key,
        ),
      )
      .join('') +
    '</div></section>' +
    people
      .map(
        (c) => '<h3>' + c.name + '</h3>' + (upcoming(model, c.key, esc) || '<p>Жоспарланған оқиға жоқ</p>'),
      )
      .join('') +
    '</div><section class="panel"><h2>Көңіл күй күнделігі</h2>' +
    history +
    '</section></div>'
  )
}
export function director(model) {
  const times = model.stats.filter((r) => r.minutes !== null)
  return (
    '<h1>Күншуақ · Бөлім есебі</h1><p>Аурухана · 2-палата · ' +
    model.period +
    ' күн · ' +
    times.length +
    ' жауап</p><div class="choices stats">' +
    [
      model.total,
      model.stats.length,
      model.stats.filter((s) => s.state === 2).length,
      times.length ? Math.round(times.reduce((a, s) => a + s.minutes, 0) / times.length) + ' мин' : '—',
    ]
      .map(
        (v, i) =>
          '<div class="panel"><strong>' +
          v +
          '</strong>' +
          ['Бала', 'Барлық өтініш', 'Аяқталды', 'Орташа жауап уақыты'][i] +
          '</div>',
      )
      .join('') +
    '</div><section class="panel"><h2>Қызметкерлер жүктемесі</h2>' +
    ['Мадина', 'Айнұр']
      .map(
        (n) =>
          '<div class="row"><b class="grow">' +
          n +
          '</b>' +
          model.stats.filter((r) => r.by === n && r.state === 1).length +
          ' жұмыста · ' +
          model.stats.filter((r) => r.by === n && r.state === 2).length +
          ' аяқталды</div>',
      )
      .join('') +
    '</section><section class="panel"><h2>Жауап күтіп отырғандар</h2>' +
    (model.stats
      .filter((r) => r.state === 0)
      .sort((a, b) => b.wait - a.wait)
      .map((r) => '<p>' + r.day + ' · ' + r.wait + ' мин</p>')
      .join('') || 'Ашық өтініш жоқ') +
    '</section>'
  )
}
