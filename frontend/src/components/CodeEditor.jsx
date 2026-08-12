import { useTranslation } from 'react-i18next';

const CodeEditor = () => {
  const { t } = useTranslation();
  return (
    <div>
      <textarea rows="20" cols="80" placeholder={t('comp.editor_placeholder')} />
    </div>
  );
};

export default CodeEditor;
