(function () {
  const e = React.createElement;
  const useMemo = React.useMemo;
  const useState = React.useState;

  function riskClass(score) {
    if (score >= 70) return 'risk-pill risk-high';
    if (score >= 40) return 'risk-pill risk-caution';
    return 'risk-pill risk-safe';
  }

  function listItems(items, keyPrefix) {
    return e(
      'ul',
      null,
      (items || []).map(function (item, idx) {
        return e('li', { key: keyPrefix + '-' + idx }, item);
      })
    );
  }

  function App() {
    const [text, setText] = useState('');
    const [file, setFile] = useState(null);
    const [inputLanguage, setInputLanguage] = useState('English');
    const [outputLanguage, setOutputLanguage] = useState('English');
    const [industry, setIndustry] = useState('general');
    const [explainLike18, setExplainLike18] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);

    const canAnalyze = useMemo(function () {
      return Boolean(file || text.trim());
    }, [file, text]);

    async function analyzeAgreement(event) {
      event.preventDefault();
      if (!canAnalyze) return;

      setLoading(true);
      setError('');
      setResult(null);

      try {
        const payload = new FormData();
        if (file) payload.append('file', file);
        payload.append('text', text);
        payload.append('inputLanguage', inputLanguage);
        payload.append('outputLanguage', outputLanguage);
        payload.append('industry', industry);
        payload.append('explainLike18', String(explainLike18));

        const response = await fetch('/api/analyze', {
          method: 'POST',
          body: payload
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || data.details || 'Analysis failed.');
        }

        setResult(data);
      } catch (err) {
        setError(err.message || 'Unable to analyze agreement right now.');
      } finally {
        setLoading(false);
      }
    }

    return e(
      'main',
      { className: 'app-shell' },
      e(
        'section',
        { className: 'panel' },
        e('h1', null, 'ClauseGuard AI'),
        e('p', { className: 'subtitle' }, 'Understand any agreement before you sign.'),
        e(
          'form',
          { onSubmit: analyzeAgreement },
          e(
            'div',
            { className: 'controls' },
            e(
              'label',
              null,
              'Input Language',
              e('input', {
                value: inputLanguage,
                onChange: function (event) {
                  setInputLanguage(event.target.value);
                }
              })
            ),
            e(
              'label',
              null,
              'Output Language',
              e('input', {
                value: outputLanguage,
                onChange: function (event) {
                  setOutputLanguage(event.target.value);
                }
              })
            ),
            e(
              'label',
              null,
              'Industry',
              e(
                'select',
                {
                  value: industry,
                  onChange: function (event) {
                    setIndustry(event.target.value);
                  }
                },
                e('option', { value: 'general' }, 'General'),
                e('option', { value: 'music' }, 'Music'),
                e('option', { value: 'lease' }, 'Lease'),
                e('option', { value: 'job' }, 'Job'),
                e('option', { value: 'freelance' }, 'Freelance')
              )
            ),
            e(
              'label',
              null,
              "Explain Like I'm 18",
              e(
                'select',
                {
                  value: String(explainLike18),
                  onChange: function (event) {
                    setExplainLike18(event.target.value === 'true');
                  }
                },
                e('option', { value: 'false' }, 'Off'),
                e('option', { value: 'true' }, 'On')
              )
            )
          ),
          e(
            'label',
            { className: 'upload-input' },
            'Upload agreement (.pdf or .txt)',
            e('input', {
              type: 'file',
              accept: '.pdf,.txt,text/plain,application/pdf',
              onChange: function (event) {
                setFile((event.target.files && event.target.files[0]) || null);
              }
            })
          ),
          e(
            'label',
            null,
            'Or paste agreement text',
            e('textarea', {
              placeholder: 'Paste contract, lease, terms, or deal text here...',
              value: text,
              onChange: function (event) {
                setText(event.target.value);
              }
            })
          ),
          e(
            'button',
            { type: 'submit', disabled: !canAnalyze || loading },
            loading
              ? e('span', null, e('span', { className: 'spinner' }), 'Analyzing...')
              : 'Analyze'
          ),
          e(
            'p',
            { className: 'helper' },
            'Supports incomplete input. More detail generally improves analysis quality.'
          ),
          error ? e('div', { className: 'error' }, error) : null
        ),
        result
          ? e(
              'section',
              { className: 'results' },
              e(
                'div',
                { className: 'result-grid' },
                e('article', { className: 'card' }, e('h3', null, 'Plain English Summary'), e('p', null, result.summary)),
                e(
                  'article',
                  { className: 'card' },
                  e('h3', null, 'Risk Score'),
                  e('p', { className: riskClass(result.risk_score) }, (result.risk_score || 0) + '/100'),
                  e('p', null, e('strong', null, 'Recommendation: '), result.recommendation)
                ),
                e('article', { className: 'card' }, e('h3', null, 'Key Risks'), listItems(result.risks, 'risk')),
                e(
                  'article',
                  { className: 'card' },
                  e('h3', null, 'Suggested Questions to Ask'),
                  listItems(result.questions, 'question')
                )
              ),
              e(
                'div',
                { className: 'disclaimer' },
                result.disclaimer || 'This is AI-generated guidance, not legal advice.'
              )
            )
          : null
      )
    );
  }

  ReactDOM.createRoot(document.getElementById('root')).render(e(App));
})();
