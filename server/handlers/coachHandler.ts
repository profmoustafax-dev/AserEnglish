import type { Request, Response } from 'express';
import { ai, extractInteractionText, isGeminiConfigured } from './aiRouter.ts';

interface CoachRequestBody {
  requestKind?: 'ask_tutor' | 'daily_plan';
  subjectId?: string;
  studentAlias?: string;
  question?: string;
  currentScreen?: string;
  currentArchetypeId?: string;
  currentArchetypeTitle?: string;
  currentAudioScript?: string;
  visibleControls?: string[];
  isSealedExam?: boolean;
  // Daily Plan fields
  daysUntilExam?: number;
  securedMarks?: number;
  totalMarks?: number;
  weakArchetypes?: Array<{ id: string; title: string; marks: number; accuracy: number }>;
  unstudiedArchetypes?: Array<{ id: string; title: string; marks: number; priority: number }>;
}

const UI_KEYWORDS_RE =
  /(button|tab|screen|click|tap|zoom|speed|audio|mic|speak|submit|timer|nav|menu|plan|library|mirror|mock|drawer|زرار|أزرار|شاشة|الشاشة|سرعة|الصوت|تايمر|توقيت|أسلم|تسليم|أرجع|أفتح|أعمل إيه هنا)/i;

export async function handleCoachRequest(req: Request, res: Response): Promise<void> {
  const body = (req.body || {}) as CoachRequestBody;
  const requestKind = body.requestKind || 'ask_tutor';

  if (requestKind === 'ask_tutor') {
    await handleAskTutor(body, res);
    return;
  }

  if (requestKind === 'daily_plan') {
    await handleDailyPlan(body, res);
    return;
  }

  res.status(400).json({ error: `Unsupported requestKind: ${requestKind}` });
}

async function handleAskTutor(body: CoachRequestBody, res: Response): Promise<void> {
  const question = (body.question || '').trim();
  const isSealedExam = Boolean(body.isSealedExam);
  const visibleControls = Array.isArray(body.visibleControls) ? body.visibleControls : [];

  if (!question) {
    res.status(400).json({ error: 'Question is required' });
    return;
  }

  // Hermetic Sealed Mirror Exam Guard (server-side hard enforcement)
  if (isSealedExam && !UI_KEYWORDS_RE.test(question)) {
    const sealedReply =
      'بص يا آسر، إنت دلوقتي جوه Sealed Mirror Exam (امتحان محاكاة مغلق). في الوضع ده أنا أقدر أشرحلك أي زرار على الشاشة أو التايمر أو طريقة التسليم بس، وممنوع أساعد في أي إجابة أو قاعدة عشان درجتك تبقى حقيقية 100%. لو خلصت ودست Submit Exam هفصّص معاك كل سؤال في الـ ROI Debrief.';
    res.status(200).json({
      answerAr: sealedReply,
      reply: sealedReply,
      mode: 'ask_tutor',
      sealedGuardActive: true,
    });
    return;
  }

  if (!isGeminiConfigured()) {
    const fallback = isSealedExam
      ? `الزراير اللي قدامك دلوقتي في الامتحان هي: ${visibleControls.join('، ') || 'التنقل بين الأسئلة، التايمر، وزرار Submit Exam'}. اضغط على أي قسم فوق عشان تنطله مباشرة، ولما تخلص اضغط Submit Exam.`
      : `بص يا آسر، خد القاعدة من زاوية تانية في ${body.currentArchetypeTitle || 'الدرس ده'}: ركّز الأول على الـ Signal Word في الجملة قبل ما تكتب، وبعدها طبّق الـ Formula اللي في المربع الأخضر على السبورة خطوة بخطوة. لو قصدك على زرار معين على الشاشة (${visibleControls.slice(0, 4).join('، ')})، جرب تضغط عليه أو اسألني عنه بالاسم.`;
    res.status(200).json({
      answerAr: fallback,
      reply: fallback,
      mode: 'ask_tutor',
      provider: 'offline-fallback',
    });
    return;
  }

  try {
    const systemInstruction = isSealedExam
      ? `You are Aser's older-brother Cairo Egyptian Arabic mentor helping a 16-year-old boy navigate the UI of Project Aser: Prep 3 English.
CRITICAL RULE: Aser is currently inside a SEALED MIRROR EXAM. You MUST ONLY answer UI / button / timer / submission questions. NEVER give English grammar rules, vocabulary meanings, story facts, dialogue answers, or hints of any kind.
Register: Calm, concise, respectful masculine Cairo Egyptian Arabic (عامية مصرية قاهرية ذكورية محترمة). Keep English UI labels verbatim in English. Max 65 words.`
      : `You are Aser's older-brother Cairo Egyptian Arabic mentor coaching a 16-year-old Egyptian boy (Prep 3 / Grade 9 Official Language Schools) for his Prep 3 English Certificate Exam (30 marks).
CRITICAL RULES:
1. Speak in authentic, calm, sharp masculine Cairo Egyptian Arabic (مذكر مفرد — NEVER MSA فصحى, NEVER childish praise like "شاطر" or "يا بطل", NEVER mention Grade 6/7/8 or "remedial").
2. Keep ALL English grammar/exam terms strictly in English (e.g. Third Conditional, Past Participle, Future Passive, Modal Verb, Bare Infinitive, Auxiliary Verb, Reported Speech, Topic Sentence, Linking Words) — NEVER use standalone Arabic grammar jargon.
3. If Aser asks about something he didn't understand from the audio/whiteboard, DO NOT repeat the existing audio script verbatim — give a FRESH, clearer Cairo Egyptian Arabic explanation with a brand-new concrete Prep 3 example!
4. If Aser asks about a button or UI control, walk him through the visible controls plainly.
5. Keep your answer focused, practical, and under 95 words.`;

    const userPrompt = [
      `Screen: ${body.currentScreen || 'Cockpit'}`,
      body.currentArchetypeId ? `Active Archetype: ${body.currentArchetypeId} — ${body.currentArchetypeTitle || ''}` : '',
      visibleControls.length ? `Visible UI Controls: ${visibleControls.join(', ')}` : '',
      body.currentAudioScript
        ? `Existing Audio Script (DO NOT repeat verbatim — explain from a fresh angle): ${body.currentAudioScript.slice(0, 600)}`
        : '',
      `Aser asks: "${question}"`,
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction: systemInstruction,
      input: userPrompt,
    });

    const answerAr = extractInteractionText(interaction);
    if (!answerAr) {
      throw new Error('Empty tutor response');
    }

    res.status(200).json({
      answerAr,
      reply: answerAr,
      mode: 'ask_tutor',
      provider: 'gemini-helium',
    });
  } catch (err) {
    console.error('[Coach AskTutor Error]', err instanceof Error ? err.message : err);
    const fallback = `بص يا آسر، في ${body.currentArchetypeTitle || 'النقطة دي'}، امسك الجملة من الـ Signal Word الأول، وشوف الزمن أو القاعدة المطلوبة في المربع الأخضر على السبورة. طبّقها على مثال واحد صغير في سرك قبل ما تكتب الإجابة.`;
    res.status(200).json({
      answerAr: fallback,
      reply: fallback,
      mode: 'ask_tutor',
      provider: 'fallback',
    });
  }
}

async function handleDailyPlan(body: CoachRequestBody, res: Response): Promise<void> {
  const days = typeof body.daysUntilExam === 'number' ? body.daysUntilExam : 25;
  const secured = typeof body.securedMarks === 'number' ? body.securedMarks : 0;
  const total = typeof body.totalMarks === 'number' ? body.totalMarks : 30;
  const weak = Array.isArray(body.weakArchetypes) ? body.weakArchetypes : [];
  const unstudied = Array.isArray(body.unstudiedArchetypes) ? body.unstudiedArchetypes : [];

  const deterministicMissions = [
    ...weak.slice(0, 2).map((w) => ({
      archetypeId: w.id,
      title: w.title,
      reasonAr: `عليه ${w.marks} درجات في الورقة وظهر فيه فخ محتاج يتقفل دلوقتي.`,
      durationMin: 18,
      expectedMarks: w.marks,
    })),
    ...unstudied.slice(0, 3).map((u) => ({
      archetypeId: u.id,
      title: u.title,
      reasonAr: `لسه مفتحتوش — بيضمنلك ${u.marks} درجات كتابية مضمونة بسرعة.`,
      durationMin: 20,
      expectedMarks: u.marks,
    })),
  ].slice(0, 3);

  const deterministicSummary =
    weak.length > 0
      ? `يا آسر، فاضل ${days} يوم على الامتحان وإحنا مأمّنين ${secured.toFixed(1)} من ${total} درجة. النهاردة هنقفل ${weak[0].title} الأول عشان أعلى عائد درجات، وبعدها نفتح درس كتابي جديد.`
      : `يا آسر، فاضل ${days} يوم وإحنا جاهزين نجمع درجات الكتابة الكبيرة الأول (${secured.toFixed(1)}/${total} لحد دلوقتي). ابدأ بالـ 3 مهمات دول بالترتيب — كل واحدة 15–20 دقيقة بس.`;

  if (!isGeminiConfigured()) {
    res.status(200).json({
      plan: {
        summaryAr: deterministicSummary,
        missions: deterministicMissions,
      },
      missions: deterministicMissions,
      mode: 'daily_plan',
      provider: 'offline-deterministic',
    });
    return;
  }

  try {
    const prompt = `Build Aser's Today's Mission Plan for Prep 3 English (30 marks, exam in ${days} days, currently secured ${secured.toFixed(1)}/30).
Weak archetypes: ${JSON.stringify(weak.slice(0, 5))}
Unstudied high-ROI archetypes: ${JSON.stringify(unstudied.slice(0, 6))}

Return ONLY valid JSON (no markdown fences) matching:
{
  "summaryAr": "2 crisp sentences in calm masculine Cairo Egyptian Arabic addressing Aser, keeping English exam terms in English",
  "missions": [
    {
      "archetypeId": "exact id from Weak or Unstudied list",
      "title": "exact English title",
      "reasonAr": "1 crisp Cairo Arabic sentence explaining why this gives the fastest marks today",
      "durationMin": 15,
      "expectedMarks": 3
    }
  ]
}
Pick exactly 3 missions (or fewer if fewer available), prioritizing Written sections (Paragraph Q7, Reading Q2, Rewrite Q4, Dialogue Q6, Story Q3, Correct Form Q5) before MCQ.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are a strict Prep 3 English exam ROI strategist speaking masculine Cairo Egyptian Arabic. Output pure JSON only.',
      input: prompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summaryAr: {
              type: 'string',
              description: '2 crisp sentences in calm masculine Cairo Egyptian Arabic addressing Aser.',
            },
            missions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  archetypeId: { type: 'string' },
                  title: { type: 'string' },
                  reasonAr: { type: 'string' },
                  durationMin: { type: 'number' },
                  expectedMarks: { type: 'number' },
                },
                required: ['archetypeId', 'title', 'reasonAr', 'durationMin', 'expectedMarks'],
              },
            },
          },
          required: ['summaryAr', 'missions'],
        },
      },
    });

    const raw = extractInteractionText(interaction);
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in daily_plan output');
    const parsed = JSON.parse(jsonMatch[0]) as {
      summaryAr?: string;
      missions?: Array<{
        archetypeId: string;
        title: string;
        reasonAr: string;
        durationMin: number;
        expectedMarks: number;
      }>;
    };

    const validIds = new Set([...weak.map((w) => w.id), ...unstudied.map((u) => u.id)]);
    const filteredMissions = (parsed.missions || [])
      .filter((m) => m && validIds.has(m.archetypeId))
      .slice(0, 3);

    const finalMissions = filteredMissions.length > 0 ? filteredMissions : deterministicMissions;
    const finalSummary = parsed.summaryAr?.trim() || deterministicSummary;

    res.status(200).json({
      plan: {
        summaryAr: finalSummary,
        missions: finalMissions,
      },
      missions: finalMissions,
      mode: 'daily_plan',
      provider: 'gemini-helium',
    });
  } catch (err) {
    console.error('[Coach DailyPlan Error]', err instanceof Error ? err.message : err);
    res.status(200).json({
      plan: {
        summaryAr: deterministicSummary,
        missions: deterministicMissions,
      },
      missions: deterministicMissions,
      mode: 'daily_plan',
      provider: 'fallback',
    });
  }
}
