import { BrandSymbol } from '../components/BrandMark'
import { Header } from '../components/Header'
import { ButtonLink, CategoryBadge, CategoryIcon } from '../components/ui'

const PREVIEW = [
  { day: 'seg', num: 30, category: 'HYDRATION' as const, label: 'Hidratação', product: 'Máscara Hidratante' },
  { day: 'qua', num: 2, category: 'NUTRITION' as const, label: 'Nutrição', product: 'Óleo de nutrição' },
  { day: 'sáb', num: 5, category: 'HYDRATION' as const, label: 'Hidratação', product: 'Máscara Hidratante' },
]

const FAQ = [
  {
    q: 'A Cronella analisa meu cabelo ou lê o rótulo dos produtos?',
    a: 'Não. Você escolhe a etapa de cada produto (hidratação, nutrição ou reconstrução). A Cronella organiza os dias e mostra o que usar, sem diagnóstico e sem promessa de resultado.',
  },
  {
    q: 'Preciso criar conta?',
    a: 'Nesta versão de demonstração, não. Seus dados ficam ligados a este navegador por um cookie e são apagados depois de 30 dias sem uso. Não coloque informações pessoais sensíveis.',
  },
  {
    q: 'Posso mudar o cronograma?',
    a: 'Pode. Gere de novo com outros dias de lavagem ou troque o produto de um dia específico direto no calendário.',
  },
  {
    q: 'Com que frequência entra a reconstrução?',
    a: 'De forma conservadora: no máximo uma vez a cada duas semanas, e só se você tiver um produto de reconstrução e lavar o cabelo duas ou mais vezes por semana.',
  },
]

export function LandingPage() {
  return (
    <div className="landing">
      <Header variant="landing" />

      <main id="conteudo">
        <section className="hero">
          <div className="hero__inner">
            <div className="hero__copy">
              <p className="eyebrow">Cronograma capilar, sem complicação</p>
              <h1 className="hero__title">Seu cabelo, <em>seu ritual.</em></h1>
              <p className="hero__lead">
                Cadastre suas máscaras, escolha os dias em que costuma lavar o cabelo e veja no calendário qual
                produto usar em cada dia.
              </p>
              <div className="hero__actions">
                <ButtonLink to="/app/prateleira">Criar meu cronograma</ButtonLink>
                <a className="btn btn--ghost" href="#como-funciona"><span>Como funciona</span></a>
              </div>
              <p className="hero__note">Grátis, sem login, direto no navegador.</p>
            </div>

            <div className="hero__visual" aria-label="Exemplo ilustrativo de cronograma">
              <div className="hero__blob" aria-hidden="true" />
              <div className="hero-card">
                <div className="hero-card__head">
                  <BrandSymbol size={28} />
                  <div>
                    <p className="hero-card__eyebrow">Exemplo</p>
                    <p className="hero-card__title">Sua semana</p>
                  </div>
                </div>
                <ul className="hero-card__list">
                  {PREVIEW.map((item) => (
                    <li key={item.day} className={`hero-card__item cat--${item.category.toLowerCase()}`}>
                      <span className="hero-card__date"><span>{item.day}</span><strong>{item.num}</strong></span>
                      <span className="hero-card__icon"><CategoryIcon category={item.category} size={20} /></span>
                      <span className="hero-card__text"><strong>{item.label}</strong><span>{item.product}</span></span>
                    </li>
                  ))}
                </ul>
                <div className="hero-card__today">
                  <p className="hero-card__eyebrow">Hoje</p>
                  <p className="hero-card__today-title">Hoje é dia de hidratação</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="como-funciona" aria-labelledby="como-funciona-title">
          <div className="section__inner">
            <p className="eyebrow">Como funciona</p>
            <h2 id="como-funciona-title" className="section__title">Três passos e seu ritual está pronto</h2>
            <ol className="steps">
              <li className="step">
                <span className="step__num">1</span>
                <h3>Monte sua prateleira</h3>
                <p>Cadastre cada produto com foto do pote, nome e a etapa: hidratação, nutrição ou reconstrução.</p>
              </li>
              <li className="step">
                <span className="step__num">2</span>
                <h3>Escolha os dias de lavagem</h3>
                <p>Marque os dias da semana em que você costuma lavar o cabelo e confira o resumo antes de confirmar.</p>
              </li>
              <li className="step">
                <span className="step__num">3</span>
                <h3>Siga o calendário</h3>
                <p>Veja 4 semanas de cronograma e abra cada dia para saber qual produto usar e como.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className="section section--tinted" aria-labelledby="prova-title">
          <div className="section__inner proof">
            <div>
              <p className="eyebrow">No calendário</p>
              <h2 id="prova-title" className="section__title">Abriu o dia, viu o pote certo</h2>
              <p className="section__lead">
                Cada dia de lavagem mostra a etapa com rótulo e ícone, o produto com a foto que você enviou e o
                passo a passo que você escreveu. Dá para marcar como concluído.
              </p>
            </div>
            <div className="proof__legend">
              <CategoryBadge category="HYDRATION" />
              <CategoryBadge category="NUTRITION" />
              <CategoryBadge category="RECONSTRUCTION" />
            </div>
          </div>
        </section>

        <section className="section" id="perguntas" aria-labelledby="faq-title">
          <div className="section__inner section__inner--narrow">
            <p className="eyebrow">Perguntas</p>
            <h2 id="faq-title" className="section__title">Antes de começar</h2>
            <div className="faq">
              {FAQ.map((item) => (
                <details key={item.q} className="faq__item">
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
            <div className="faq__cta">
              <ButtonLink to="/app/prateleira">Criar meu cronograma</ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer__inner">
          <p className="footer__brand">cronella<span>.</span> <span className="footer__tag">Seu cabelo, seu ritual.</span></p>
          <p className="footer__privacy">
            <strong>Privacidade:</strong> versão de demonstração. Guardamos só os produtos, fotos de potes e dias que
            você cadastrar, ligados a um cookie deste navegador, e apagamos tudo após 30 dias sem uso. Sem anúncios e
            sem rastreadores.
          </p>
          <p className="footer__credit">Projetos Fofos, Código de Verdade · EP 01 · @jacque_tech</p>
        </div>
      </footer>
    </div>
  )
}
