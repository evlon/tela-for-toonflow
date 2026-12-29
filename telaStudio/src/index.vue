<template>
  <nodeSkeleton v-bind="nodeProps" :previewReady="true" class="telaStudioNode" style="width: 920px">
    <div class="studioShell nodrag nopan nowheel" @pointerdown.stop>
      <header class="studioHeader">
        <div class="brandBlock">
          <span class="brandMark">TELA / STUDIO</span>
          <div class="titleRow">
            <h1>TELA 成片</h1>
            <span class="edition">原生编排台 · 单轨工程</span>
          </div>
        </div>
        <div class="headerStatus">
          <span class="saveState" :class="saveState"><i></i>{{ saveLabel }}</span>
          <span class="headerDivider"></span>
          <span class="clipCount">{{ project.clips.length }} 段</span>
          <strong>{{ fmtClock(totalDuration) }}</strong>
        </div>
      </header>

      <div v-if="errorMessage" class="messageBar messageError">
        <span>{{ errorMessage }}</span>
        <button title="关闭提示" @click="errorMessage = ''">×</button>
      </div>
      <div v-if="noticeMessage && !pendingOffers.length" class="messageBar messageNotice">
        <span>{{ noticeMessage }}</span>
        <button title="关闭提示" @click="noticeMessage = ''">×</button>
      </div>

      <section class="toolbar">
        <div class="toolGroup">
          <button class="btn" :class="{ btnOn: showMaterials && sourceTab === 'canvas' }" :aria-pressed="showMaterials && sourceTab === 'canvas'" :disabled="exporting || episodeState.running" @click="toggleCanvasPanel">
            <span class="toolGlyph">▦</span>画布节点<span v-if="canvasVideoCandidates.length" class="countBadge countMuted">{{ canvasVideoCandidates.length }}</span>
          </button>
          <button class="btn" :class="{ btnOn: showMaterials && sourceTab === 'workspace' }" :aria-pressed="showMaterials && sourceTab === 'workspace'" :disabled="busy === 'import' || exporting" @click="toggleMaterials">
            <span class="btnPlus">＋</span>工作区素材
          </button>
          <button class="btn" :disabled="checkingUpdates || busy === 'import' || exporting" @click="checkUpdates">
            {{ checkingUpdates ? '检查中…' : '检查更新' }}
            <span v-if="pendingOffers.length" class="countBadge">{{ pendingOffers.length }}</span>
          </button>
          <button class="btn btnAi" :class="{ btnOn: showAi }" :aria-pressed="showAi" :disabled="exporting || episodeState.running" @click="toggleAiPanel">
            <span class="aiSpark">✦</span>{{ showAi ? '收起 AI' : 'AI 助手' }}
          </button>
        </div>
        <div class="transport">
          <button class="playButton" :disabled="!project.clips.length || exporting" :aria-label="playing ? '暂停预览' : '播放预览'" @click="togglePlay">
            {{ playing ? 'Ⅱ' : '▶' }}
          </button>
          <div class="transportTime">
            <strong>{{ fmtClock(playhead) }}</strong>
            <span>/ {{ fmtClock(totalDuration) }}</span>
          </div>
          <button class="btn btnGhost" :disabled="playing || !project.clips.length" @click="restartPreview">回到开头</button>
        </div>
      </section>

      <div v-if="pendingOffers.length && ready" class="updateStack">
        <article v-for="offer in pendingOffers" :key="offer.sourceKey + offer.versionId" class="updateCard">
          <div class="updateIcon">{{ offer.kind === 'video' ? '↻' : '♫' }}</div>
          <div class="updateCopy">
            <strong>{{ offerTitle(offer) }}</strong>
            <span>{{ offerDetail(offer) }}</span>
          </div>
          <div class="updateActions">
            <button class="btn btnSmall btnAccent" :disabled="busy === 'import' || exporting" @click="acceptOffer(offer)">
              {{ offerActionLabel(offer) }}
            </button>
            <button class="btn btnSmall" :disabled="exporting" @click="ignoreOffer(offer)">保留旧版</button>
          </div>
        </article>
      </div>

      <div v-if="showMaterials" class="materialPanel">
        <div class="sourceTop">
          <div class="sourceTabs" role="tablist" aria-label="素材来源">
            <button role="tab" :aria-selected="sourceTab === 'canvas'" :class="{ active: sourceTab === 'canvas' }" @click="switchSourceTab('canvas')">
              <span class="tabGlyph">▦</span>画布输出<em>{{ canvasVideoCandidates.length }}</em>
            </button>
            <button role="tab" :aria-selected="sourceTab === 'workspace'" :class="{ active: sourceTab === 'workspace' }" @click="switchSourceTab('workspace')">
              <span class="btnPlus">＋</span>工作区素材<em>{{ materials.length }}</em>
            </button>
          </div>
          <button class="iconButton" aria-label="关闭素材面板" @click="showMaterials = false">×</button>
        </div>

        <template v-if="sourceTab === 'canvas'">
          <div class="canvasTopline">
            <div class="canvasIntro">
              <span class="eyebrow">LIVE CANVAS · {{ canvas.nodesTotal }} NODES</span>
              <small v-if="canvasScanning">正在读取实时画布…</small>
              <small v-else-if="!canvasVideoCandidates.length && !canvasAudioCandidates.length">没有读到已完成的上游视频或音频输出。生成完成后重新扫描即可。</small>
              <small v-else>发现 {{ canvasVideoCandidates.length }} 条视频{{ canvasAudioCandidates.length ? `、${canvasAudioCandidates.length} 条音频` : '' }}；不连到本节点也能采集，采集时冻结当前输出版本。</small>
            </div>
            <div class="canvasTools">
              <button class="btn btnTiny" :disabled="!selectableCanvasVideos.length || canvasImporting || exporting" @click="toggleAllCanvasCandidates(!allCanvasSelected)">{{ allCanvasSelected ? '取消全选' : '全选视频' }}</button>
              <button class="btn btnTiny" :disabled="canvasScanning || canvasImporting || exporting" @click="scanCanvas(true)">{{ canvasScanning ? '扫描中…' : '刷新画布' }}</button>
              <button class="btn btnTiny btnAccent" :disabled="canvasScanning || canvasImporting || exporting || !selectedCanvasCount" @click="importSelectedCanvas()">{{ canvasImporting ? '正在冻结…' : `采集所选${selectedCanvasCount ? ` (${selectedCanvasCount})` : ''}` }}</button>
            </div>
          </div>

          <div v-if="canvasScanning && !canvas.candidates.length" class="materialEmpty">正在查看画布上已经完成的输出…</div>
          <div v-else-if="!canvasVideoCandidates.length && !canvasAudioCandidates.length" class="materialEmpty">
            <strong>画布上暂时没有可采集的成品。</strong>
            <span>先在 Toonflow 里把画面或声音生成出来，再回到这里刷新；Tela Studio 不会替你调用生成模型。</span>
          </div>
          <div v-else class="canvasBody">
            <div v-if="canvasPreviewCandidate" class="canvasPreview">
              <div class="canvasPreviewScreen">
                <video v-if="canvasPreviewCandidate.kind === 'video' && canvasPreviewUrl" :src="canvasPreviewUrl" muted playsinline preload="metadata"></video>
                <span v-else-if="canvasPreviewUrl" class="canvasAudioGlyph">♫</span>
                <span v-else class="scanNote">读取预览…</span>
              </div>
              <div class="canvasPreviewCopy">
                <span class="eyebrow">预览 · {{ canvasPreviewCandidate.nodeType }}</span>
                <strong :title="canvasPreviewCandidate.label">{{ canvasPreviewCandidate.label }}</strong>
                <small v-if="canvasPreviewCandidate.nodeSummary" :title="canvasPreviewCandidate.nodeSummary">{{ canvasPreviewCandidate.nodeSummary }}</small>
              </div>
              <audio v-if="canvasPreviewCandidate.kind === 'audio' && canvasPreviewUrl" :src="canvasPreviewUrl" controls></audio>
              <button class="iconButton" aria-label="关闭素材预览" @click="closeCanvasPreview">×</button>
            </div>

            <div class="canvasColumns" :class="{ hasAudio: canvasAudioCandidates.length }">
              <section class="canvasColumn">
                <header><span><b>▶</b> 视频输出</span><em>{{ canvasVideoCandidates.length }}</em></header>
                <div v-if="!canvasVideoCandidates.length" class="canvasColumnEmpty">画布上没有视频输出。</div>
                <div v-else class="canvasScroll">
                  <article v-for="candidate in canvasVideoCandidates" :key="candidate.id" class="canvasCandidate" :class="{ checked: selectedSources[candidate.id] && !existingCanvasSourceKeys.has(candidate.id), existing: existingCanvasSourceKeys.has(candidate.id), previewing: canvasPreviewId === candidate.id }">
                    <label>
                      <input type="checkbox" :checked="Boolean(selectedSources[candidate.id]) && !existingCanvasSourceKeys.has(candidate.id)" :disabled="existingCanvasSourceKeys.has(candidate.id) || canvasImporting || exporting" @change="onCanvasCandidateChange(candidate, $event)">
                      <span class="canvasGlyph">▶</span>
                      <span class="canvasCopy">
                        <strong :title="candidate.label">{{ candidate.label }}</strong>
                        <small :title="candidate.fileName">{{ candidate.nodeType }} · {{ candidate.outputKey }}{{ candidate.nodeSummary ? ` · ${candidate.nodeSummary}` : '' }}</small>
                      </span>
                    </label>
                    <button class="canvasPeek" :disabled="canvasImporting" @click="previewCanvasCandidate(candidate)">{{ canvasPreviewId === candidate.id ? '查看中' : '预览' }}</button>
                    <span v-if="existingCanvasSourceKeys.has(candidate.id)" class="canvasUsed">已在工程</span>
                  </article>
                </div>
              </section>

              <section v-if="canvasAudioCandidates.length" class="canvasColumn canvasColumnAudio">
                <header><span><b>♫</b> 音频输出 · 单选作独立音轨</span><em>{{ canvasAudioCandidates.length }}</em></header>
                <div class="canvasScroll">
                  <article v-for="candidate in canvasAudioCandidates" :key="candidate.id" class="canvasCandidate" :class="{ checked: selectedSources[candidate.id] && !existingCanvasSourceKeys.has(candidate.id), existing: existingCanvasSourceKeys.has(candidate.id), previewing: canvasPreviewId === candidate.id }">
                    <label>
                      <input type="checkbox" :checked="Boolean(selectedSources[candidate.id]) && !existingCanvasSourceKeys.has(candidate.id)" :disabled="existingCanvasSourceKeys.has(candidate.id) || canvasImporting || exporting" @change="onCanvasCandidateChange(candidate, $event)">
                      <span class="canvasGlyph audio">♫</span>
                      <span class="canvasCopy">
                        <strong :title="candidate.label">{{ candidate.label }}</strong>
                        <small :title="candidate.fileName">{{ candidate.nodeType }} · {{ candidate.fileName }}</small>
                      </span>
                    </label>
                    <button class="canvasPeek" :disabled="canvasImporting" @click="previewCanvasCandidate(candidate)">{{ canvasPreviewId === candidate.id ? '查看中' : '预览' }}</button>
                    <span v-if="existingCanvasSourceKeys.has(candidate.id)" class="canvasUsed">已在工程</span>
                  </article>
                </div>
              </section>
            </div>
          </div>
        </template>

        <template v-else>
          <div class="materialHeader">
            <div>
              <span class="eyebrow">WORKSPACE LIBRARY</span>
              <h3>工作区里的素材</h3>
            </div>
            <div class="materialHeaderActions">
              <span v-if="scanning" class="scanNote">正在查看工作区…</span>
              <button class="btn btnSmall" @click="scanMaterials">刷新</button>
            </div>
          </div>
          <div v-if="!materials.length && !scanning" class="materialEmpty">
            <strong>工作区里还没有找到可直接编排的视频或音频。</strong>
            <span>把成片放进工作区，或切换到「画布输出」直接采集已经完成的上游节点。</span>
          </div>
          <div v-else class="materialScroll">
            <div v-if="videoMaterials.length" class="materialGroup">
              <span class="materialGroupTitle">视频 · 作为独立片段从 00:00 剪辑</span>
              <div class="materialGrid">
                <div v-for="material in videoMaterials" :key="material.path" class="materialItem">
                  <div class="materialType">▶</div>
                  <div class="materialName" :title="material.path">{{ material.name }}</div>
                  <button class="btn btnTiny" :disabled="!project.clips.length && !allowFirstVideo || busy === 'import' || exporting" @click="addVideoMaterial(material)">加入片段</button>
                </div>
              </div>
            </div>
            <div v-if="audioMaterials.length" class="materialGroup">
              <span class="materialGroupTitle">音频 · 作为独立音轨覆盖整片</span>
              <div class="materialGrid">
                <div v-for="material in audioMaterials" :key="material.path" class="materialItem materialItemAudio">
                  <div class="materialType materialTypeAudio">♫</div>
                  <div class="materialName" :title="material.path">{{ material.name }}</div>
                  <button class="btn btnTiny" :disabled="!project.clips.length || busy === 'import' || exporting" @click="setIndependentAudioFromMaterial(material)">设为音轨</button>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>

      <section v-if="showAi" class="aiPanel" aria-label="Tela Studio AI 助手">
        <header class="aiHeader">
          <div class="aiTitle">
            <span class="aiMark">✦</span>
            <div>
              <span class="eyebrow">TELA STUDIO · PRODUCTION ASSISTANT</span>
              <h3>制片助理</h3>
            </div>
            <span class="aiScope">只提建议 · 改动由你确认</span>
          </div>
          <div class="aiHeaderTools">
            <label class="aiModelSelect">
              <span>对话模型</span>
              <select v-model="aiModelKey" :disabled="aiThinking || aiApplying || !aiModels.length" @change="rememberAiModel">
                <option v-if="!aiModels.length" value="">{{ aiLoadingModels ? '正在读取…' : '暂无可用模型' }}</option>
                <option v-for="model in aiModels" :key="model.providerId + '::' + model.modelId" :value="model.providerId + '::' + model.modelId">{{ model.label }}{{ model.providerLabel ? ` · ${model.providerLabel}` : '' }}</option>
              </select>
            </label>
            <button class="iconButton" :disabled="aiThinking" aria-label="刷新可用模型" title="刷新可用模型" @click="loadAiModels">↻</button>
          <button class="iconButton" aria-label="关闭 AI 助手" @click="cancelAi(); showAi = false">×</button>
          </div>
        </header>

        <div class="aiBody">
          <div class="aiConversation">
            <div ref="aiChatEl" class="aiChat" aria-live="polite">
              <article v-for="turn in aiTurns" :key="turn.id" class="aiTurn" :class="`role-${turn.role}`">
                <span class="aiRole">{{ turn.role === 'user' ? '你' : turn.role === 'note' ? '记录' : '助理' }}</span>
                <div class="aiBubble">
                  <p v-if="turn.text">{{ turn.text }}</p>
                  <p v-if="turn.notice" class="aiNotice"><span class="aiPulse"></span>{{ turn.notice }}</p>
                </div>
              </article>
            </div>
            <div class="aiComposer">
              <textarea v-model="aiInput" rows="2" :disabled="aiThinking || aiApplying || exporting || episodeState.running" placeholder="例如：把画布上已经完成的成片按顺序收进 Tela Studio，暂定每集 60 秒。" @keydown.ctrl.enter.prevent="sendAiMessage"></textarea>
              <div class="aiComposerFoot">
                <span>{{ aiModelError || (aiModels.length ? 'Ctrl + Enter 发送。AI 读取节点名称、状态和输出位置，不上传视频本体。' : '需要先在 Toonflow 中启用一个可用的对话模型。') }}</span>
                <div>
                  <button v-if="aiThinking" class="btn btnTiny btnDangerGhost" @click="cancelAi">停止</button>
                  <button class="btn btnTiny btnAccent" :disabled="aiThinking || aiApplying || exporting || episodeState.running || !aiModels.length || !aiInput.trim()" @click="sendAiMessage">{{ aiThinking ? '等回答…' : '发送' }}</button>
                </div>
              </div>
            </div>
          </div>

          <aside class="aiActionPane">
            <section class="aiGuide">
              <span class="eyebrow">HOW IT WORKS</span>
              <ol>
                <li><b>读画布</b><span>读取当前画布的节点、名称、状态和输出。</span></li>
                <li><b>提建议</b><span>给出选哪些成片、按什么顺序、推荐每集秒数。</span></li>
                <li><b>你确认</b><span>点采纳后才冻结并加入工程，之后继续手工剪辑。</span></li>
              </ol>
            </section>

            <section v-if="aiProposal" class="aiProposal">
              <div class="aiProposalHead">
                <span class="eyebrow">PROPOSAL · 等待确认</span>
                <strong>{{ aiProposal.title }}</strong>
                <p v-if="aiProposal.rationale">{{ aiProposal.rationale }}</p>
              </div>
              <dl>
                <div><dt>视频</dt><dd>{{ aiProposal.selectedNames.join('、') || '不新增' }}</dd></div>
                <div><dt>独立音轨</dt><dd>{{ aiProposal.audioName || '不加入' }}</dd></div>
                <div><dt>每集目标</dt><dd>{{ aiProposal.episodeSeconds }} 秒</dd></div>
              </dl>
              <p v-if="aiProposalStale" class="aiWarning">画布在建议生成后发生了变化，这份建议已过期；请让 AI 重新检查后再试。</p>
              <p v-if="aiModelError" class="aiWarning">{{ aiModelError }}</p>
              <div class="aiProposalActions">
                <button class="btn btnTiny btnAccent" :disabled="aiApplying || aiProposalStale || exporting || episodeState.running" @click="applyAiProposal">{{ aiApplying ? '正在采集…' : '采纳并采集' }}</button>
                <button class="btn btnTiny" :disabled="aiApplying" @click="discardAiProposal">丢弃建议</button>
              </div>
              <small>采纳只创建片段、独立音轨与集长设置；不会自动删除旧片段或自动导出。</small>
            </section>

            <section v-else class="aiProposal aiProposalIdle">
              <span class="eyebrow">PROPOSAL</span>
              <p>还没有待确认提案。AI 整理好采片顺序后，会先出现在这里，不会直接改变工程。</p>
            </section>

            <section v-if="undoPoint" class="aiUndo">
              <span class="eyebrow">UNDO AI ADOPTION</span>
              <p>{{ undoPoint.label }}</p>
              <button class="btn btnTiny" :disabled="aiApplying || exporting || episodeState.running" @click="undoLastAi">撤销到采纳前</button>
              <small>撤销会覆盖采纳 AI 建议之后做过的手动调整和导出记录。</small>
            </section>
          </aside>
        </div>
      </section>

      <section v-if="showExports" class="exportsPanel" aria-label="导出记录">
        <header class="exportsHeader">
          <div>
            <span class="eyebrow">DELIVERED FILES</span>
            <h3>导出记录</h3>
          </div>
          <div class="exportsHeadMeta">
            <span>{{ project.exports.length }} 份成片</span>
            <button class="iconButton" aria-label="关闭导出记录" @click="showExports = false">×</button>
          </div>
        </header>
        <div v-if="!project.exports.length" class="materialEmpty">
          <strong>还没有导出成片。</strong>
          <span>导出整片或分集后，文件会出现在这里；分集不会拿其中一集去覆盖整片输出。</span>
        </div>
        <div v-else class="exportsList">
          <article v-for="(record, index) in project.exports" :key="record.id" class="exportRecord">
            <span class="exportOrdinal">{{ String(project.exports.length - index).padStart(2, '0') }}</span>
            <div class="exportRecordMain">
              <div class="exportRecordTitle">
                <span class="exportKind" :class="{ episode: record.kind === 'episode' }">{{ record.kind === 'episode' ? `第 ${(record.episodeIndex || 0) + 1} / ${record.episodeCount || 1} 集` : '整片' }}</span>
                <strong :title="record.path">{{ basename(record.path) }}</strong>
              </div>
              <small>{{ fmtDate(record.createdAt) }} · {{ fmtPrecise(record.totalDuration) }} · {{ record.clipCount }} 段 · {{ record.width }}×{{ record.height }} / {{ record.fps }} fps</small>
              <span class="exportRecordPath" :title="record.path">{{ record.path }}</span>
            </div>
            <span class="exportRecordMode">{{ record.mode }}</span>
          </article>
        </div>
      </section>

      <div v-if="!ready" class="loadingPane">
        <span class="loadingSpinner"></span>
        <p>正在展开 Tela 成片工程…</p>
      </div>

      <div v-else-if="!project.clips.length" class="emptyPane">
        <div class="emptyFilm" aria-hidden="true">
          <div class="filmPerf top"></div>
          <div class="filmWindow"><span>01</span><span>02</span><span>03</span></div>
          <div class="filmPerf bottom"></div>
        </div>
        <span class="eyebrow">ONE WORKSPACE · ONE CUT</span>
        <h2>先把已经做好的镜头，放上剪辑台。</h2>
        <p>连接上游视频输出，或从工作区挑选素材。这个节点不调用模型，只负责把成片剪顺、排好、导出。</p>
        <div class="emptyActions">
          <button class="btn btnAccent" :disabled="busy === 'import' || exporting" @click="toggleMaterials">从工作区选素材</button>
          <button v-if="incomingCandidates.length" class="btn" @click="acceptOffer(incomingCandidates[0])">接入「{{ incomingCandidates[0].name }}」</button>
        </div>
        <div class="emptySteps">
          <span><b>01</b> 选已完成的上游成片</span>
          <span><b>02</b> 拖排顺序、剪出入点、处理原声与音轨</span>
          <span><b>03</b> 导出一份新的 H.264 / AAC MP4</span>
        </div>
        <div v-if="incomingCandidates.length" class="incomingHint">
          画布输入已到：{{ incomingCandidates.map(item => item.name).join(' · ') }}
        </div>
      </div>

      <template v-else>
        <section class="stage">
          <div class="viewerColumn">
            <div class="viewerFrame">
              <video ref="playerEl" class="previewVideo" playsinline preload="metadata" @contextmenu.prevent></video>
              <div class="viewerTopLabel">
                <span class="liveDot" :class="{ pulsing: playing }"></span>
                {{ playing ? '正在预览' : '已暂停' }}
                <span v-if="selectedClip" class="viewerClipName">{{ selectedClip.name }}</span>
              </div>
              <div v-if="previewLoading" class="viewerLoading"><span class="loadingSpinner"></span></div>
              <button v-if="!playing && ready" class="viewerPlay" aria-label="从当前位置播放" @click="togglePlay">▶</button>
              <div class="viewerBottomLabel">
                <span>{{ selectedClip ? `片段 ${String(selectedIndex + 1).padStart(2, '0')} / ${String(project.clips.length).padStart(2, '0')}` : '' }}</span>
                <span>{{ previewSizeLabel }}</span>
              </div>
            </div>
            <div class="scrubberRow">
              <input class="seekRange" type="range" min="0" :max="Math.max(totalDuration, 0.01)" step="0.01" :value="playhead" :disabled="exporting" aria-label="全片预览位置" @input="onSeekInput">
            </div>
            <div class="viewerFoot">
              <span class="mono">{{ fmtPrecise(playhead) }} <i>/</i> {{ fmtPrecise(totalDuration) }}</span>
              <span class="viewerHint">预览有压缩；导出以冻结源为准</span>
            </div>
            <div class="mixerCard">
              <div class="mixerIcon">♫</div>
              <div class="mixerCopy">
                <span class="eyebrow">INDEPENDENT AUDIO</span>
                <strong v-if="project.independentAudio">{{ project.independentAudio.label }}</strong>
                <strong v-else class="mutedStrong">未加入独立音轨</strong>
                <small v-if="project.independentAudio">{{ fmtPrecise(project.independentAudio.duration) }} · 混入全片，不替换片段对白</small>
                <small v-else>每个片段可单独保留原声或静音</small>
              </div>
              <div class="mixerActions">
                <button class="btn btnTiny" :disabled="exporting" @click="toggleMaterials">{{ project.independentAudio ? '更换' : '选用' }}</button>
                <button v-if="project.independentAudio" class="btn btnTiny btnDangerGhost" :disabled="exporting" @click="removeIndependentAudio">移除</button>
              </div>
            </div>
          </div>

          <aside v-if="selectedClip" class="inspector">
            <div class="inspectorKicker">
              <span class="clipNumber">{{ String(selectedIndex + 1).padStart(2, '0') }}</span>
              <span>片段参数</span>
              <span class="clipDurationBadge">{{ fmtPrecise(clipLength(selectedClip)) }}</span>
            </div>
            <h2 class="inspectorTitle" :title="selectedClip.name">{{ selectedClip.name }}</h2>
            <div class="trimBlock">
              <div class="fieldLabel">入出点 <span>{{ fmtPrecise(selectedClip.inPoint) }} → {{ fmtPrecise(selectedClip.outPoint) }}</span></div>
              <div ref="trimRailEl" class="trimRail">
                <div class="trimRailBase"></div>
                <div class="trimRailActive" :style="{ left: trimPercent(selectedClip.inPoint) + '%', right: (100 - trimPercent(selectedClip.outPoint)) + '%' }"></div>
                <div class="trimDim left" :style="{ width: trimPercent(selectedClip.inPoint) + '%' }"></div>
                <div class="trimDim right" :style="{ width: (100 - trimPercent(selectedClip.outPoint)) + '%' }"></div>
                <button class="trimHandle trimIn" :disabled="playing || exporting" aria-label="拖动片段入点" @pointerdown.prevent.stop="startTrimDrag('in', $event)" @keydown="onTrimKey('in', $event)"></button>
                <button class="trimHandle trimOut" :disabled="playing || exporting" aria-label="拖动片段出点" @pointerdown.prevent.stop="startTrimDrag('out', $event)" @keydown="onTrimKey('out', $event)"></button>
              </div>
              <div class="trimReadout"><span>原素材 {{ fmtPrecise(selectedClip.duration) }}</span><span>裁后 {{ fmtPrecise(clipLength(selectedClip)) }}</span></div>
              <div class="nudgeRow">
                <span>入点</span>
                <button class="nudgeBtn" :disabled="playing || exporting" @click="nudgeTrim('in', -0.1)">−0.1</button>
                <button class="nudgeBtn" :disabled="playing || exporting" @click="nudgeTrim('in', 0.1)">＋0.1</button>
                <span class="nudgeSplit">出点</span>
                <button class="nudgeBtn" :disabled="playing || exporting" @click="nudgeTrim('out', -0.1)">−0.1</button>
                <button class="nudgeBtn" :disabled="playing || exporting" @click="nudgeTrim('out', 0.1)">＋0.1</button>
              </div>
            </div>

            <div class="optionBlock">
              <div class="fieldLabel">这个片段的声音</div>
              <div class="segmented">
                <button :class="{ active: !selectedClip.muted }" :disabled="!selectedClip.hasAudio || exporting" @click="setClipMuted(false)">保留原声</button>
                <button :class="{ active: selectedClip.muted }" :disabled="exporting" @click="setClipMuted(true)">静音</button>
              </div>
              <p class="fieldHelp">{{ selectedClip.hasAudio ? (selectedClip.muted ? '导出时填入等长静音；独立音轨仍可覆盖全片。' : '裁剪时连同原声一起裁切，不补偿音量。') : '上游画面没有音轨；导出时自动填入等长静音。' }}</p>
            </div>

            <div class="versionCard">
              <div class="versionHead"><span class="lockMark">▣</span><span>固定源版本</span><code>{{ shortVersion(selectedClip.versionId) }}</code></div>
              <div class="versionSource" :title="selectedClip.sourceUrl">{{ selectedClip.sourceUrl }}</div>
              <div class="versionFoot">
                <span>已冻结 {{ fmtDate(selectedClip.capturedAt) }}</span>
                <span v-if="selectedClip.archived.length" class="archiveNote">保留 {{ selectedClip.archived.length }} 个旧版快照</span>
              </div>
            </div>

            <div class="inspectorMove">
              <button class="btn btnTiny" :disabled="selectedIndex === 0 || exporting" @click="moveSelected(-1)">← 提前</button>
              <button class="btn btnTiny" :disabled="selectedIndex >= project.clips.length - 1 || exporting" @click="moveSelected(1)">延后 →</button>
              <button class="btn btnTiny btnDangerGhost" :disabled="exporting" @click="removeSelectedClip">移除片段</button>
            </div>
          </aside>
        </section>

        <section class="timelineArea">
          <div class="timelineHeader">
            <div><span class="eyebrow">MAIN VIDEO TRACK</span><h3>主视频轨 <small>拖动卡片排序 · 在右侧剪出入点</small></h3></div>
            <span class="timelineTotal">合计 <b>{{ fmtPrecise(totalDuration) }}</b></span>
          </div>
          <div class="ruler">
            <span v-for="(mark, index) in rulerMarks" :key="index" :style="{ left: mark.pct + '%' }">{{ fmtRuler(mark.time) }}</span>
          </div>
          <div class="sequenceTrack" :class="{ dragging: dragFrom !== null }" @dragover.prevent>
            <div
              v-for="(clip, index) in project.clips"
              :key="clip.id"
              class="clipCard"
              :class="{ selected: selectedClip && selectedClip.id === clip.id, muted: clip.muted, dragSource: dragFrom === index, dropTarget: dragOver === index && dragFrom !== index }"
              :style="{ '--clipTone': clipTones[index % clipTones.length], flexGrow: clipFlex(clip) }"
              draggable="true"
              @click="selectClip(index)"
              @dragstart="startReorder(index, $event)"
              @dragenter.prevent="dragOver = index"
              @dragover.prevent="dragOver = index"
              @drop.prevent="dropReorder(index)"
              @dragend="endReorder"
            >
              <div class="clipCardTop">
                <span class="clipOrdinal">{{ String(index + 1).padStart(2, '0') }}</span>
                <span class="clipLen">{{ fmtPrecise(clipLength(clip)) }}</span>
              </div>
              <div class="clipCardName">{{ clip.name }}</div>
              <div class="clipCardFoot">
                <span class="clipVersion">v·{{ shortVersion(clip.versionId) }}</span>
                <span class="clipAudioTag">{{ clip.muted || !clip.hasAudio ? '静音' : '原声' }}</span>
              </div>
              <div class="clipCardGrip" aria-hidden="true">⋮⋮</div>
            </div>
            <button class="addClipTile" :disabled="busy === 'import' || exporting" aria-label="从工作区添加片段" @click="toggleMaterials"><span>＋</span><small>加片段</small></button>
          </div>
          <div class="timelineFoot">
            <span>每段独立取景 · 统一输出 {{ exportDimensions.width }}×{{ exportDimensions.height }} / {{ exportDimensions.fps }} fps</span>
            <span>移除片段不会删除冻结源</span>
          </div>
        </section>

        <footer class="exportDock">
          <div class="exportCopy">
            <span class="eyebrow">SEQUENCE EXPORT · 分集与整片</span>
            <strong>{{ exportSummary }}</strong>
            <small>{{ exportSubline }}</small>
          </div>
          <label class="episodeSetting">
            <span>每集目标</span>
            <span class="episodeInputWrap">
              <input type="number" min="5" max="3600" step="1" :value="episodeTargetInput" :disabled="exporting || episodeState.running" aria-label="每集目标秒数" @input="onEpisodeInput" @change="applyEpisodeTarget">
              <i>秒</i>
            </span>
            <small>{{ episodeSummary }}</small>
          </label>
          <div class="exportActions">
            <button v-if="exporting" class="btn btnDangerGhost" @click="cancelExport">取消导出</button>
            <button class="btn exportHistoryButton" :class="{ btnOn: showExports }" :aria-expanded="showExports" :disabled="exporting || episodeState.running" @click="toggleExportsPanel">记录 {{ project.exports.length }}</button>
            <button class="exportButton exportSingle" :disabled="exporting || busy === 'import' || episodeState.running || !project.clips.length" title="把当前整条时间线导为一份 MP4，并回写到视频输出端口" @click="exportFilm">
              <span v-if="exporting && !episodeState.running" class="exportProgressTrack"><i :style="{ width: exportPercent + '%' }"></i></span>
              <span>{{ exporting && !episodeState.running ? `整片 ${exportPercent}%` : '导出整片' }}</span>
            </button>
            <button class="exportButton exportEpisodes" :disabled="exporting || busy === 'import' || episodeState.running || !project.clips.length" :title="`按每集目标 ${project.episodeSeconds} 秒拆成 ${episodePlans.length} 份 MP4`" @click="exportEpisodes">
              <span v-if="exporting && episodeState.running" class="exportProgressTrack"><i :style="{ width: exportPercent + '%' }"></i></span>
              <span>{{ exporting && episodeState.running ? `分集 ${episodeState.current}/${episodeState.total}` : '分集导出' }}</span>
            </button>
          </div>
          <div v-if="episodeState.running || episodeState.completed" class="exportStatus">
            <span v-if="episodeState.running">正在导出第 {{ episodeState.current }} / {{ episodeState.total }} 集 · 已完成 {{ episodeState.completed }} 集 · 当前集 {{ exportPercent }}%</span>
            <span v-else-if="episodeState.failed">分集导出已停止：已完成 {{ episodeState.completed }} / {{ episodeState.total }} 集，已完成文件保留在导出记录。</span>
            <span v-else>分集导出完成 {{ episodeState.completed }} / {{ episodeState.total }} 集，可在导出记录查看每集文件。</span>
          </div>
          <div v-if="exportError" class="exportError">{{ exportError }}</div>
        </footer>
      </template>

      <audio ref="externalAudioEl" preload="metadata"></audio>
    </div>
  </nodeSkeleton>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useVueFlow } from "@vue-flow/core";
import { nodeSkeleton, useNode } from "@toonflow/nodes-scaffold/runtime";
import {
  STUDIO_MAX_EPISODE_SECONDS, STUDIO_MIN_EPISODE_SECONDS,
  basenameOf, clampNumber, describeProposalSelection, planEpisodes, snapshotCanvas, stemOf,
} from "./studioCore";
import type { CanvasCandidate, CanvasSnapshot, EpisodePlan } from "./studioCore";

defineOptions({ inheritAttrs: false });

type Clip = {
  id: string;
  name: string;
  sourceKey: string;
  sourceUrl: string;
  versionId: string;
  capturedAt: string;
  snapshotPath: string;
  mimeType: string;
  duration: number;
  width: number;
  height: number;
  fps: number;
  hasAudio: boolean;
  inPoint: number;
  outPoint: number;
  muted: boolean;
  archived: ArchivedVersion[];
};

type ArchivedVersion = {
  versionId: string;
  capturedAt: string;
  snapshotPath: string;
  sourceUrl: string;
};

type IndependentAudio = ArchivedVersion & {
  id: string;
  label: string;
  sourceKey: string;
  mimeType: string;
  duration: number;
  archived: ArchivedVersion[];
};

type ExportRecord = {
  id: string;
  path: string;
  createdAt: string;
  clipCount: number;
  totalDuration: number;
  width: number;
  height: number;
  fps: number;
  mode: string;
  kind?: "film" | "episode";
  episodeIndex?: number;
  episodeCount?: number;
};

type StudioProject = {
  schemaVersion: 1;
  clips: Clip[];
  independentAudio: IndependentAudio | null;
  ignoredVersions: Record<string, string>;
  exports: ExportRecord[];
  episodeSeconds: number;
  aiModelKey: string;
};

type Offer = {
  sourceKey: string;
  kind: "video" | "audio";
  url: string;
  name: string;
  mimeType: string;
  versionId: string;
  size: number;
  detectedAt: string;
};

type Material = { path: string; name: string; kind: "video" | "audio" };
type TrimSide = "in" | "out";
type SourceTab = "canvas" | "workspace";
type AiModel = { providerId: string; modelId: string; label: string; providerLabel?: string };
type AiTurn = { id: string; role: "user" | "assistant" | "note"; text: string; notice?: string };
type AiProposal = {
  id: string;
  selectedIds: string[];
  selectedNames: string[];
  audioId: string | null;
  audioName: string;
  episodeSeconds: number;
  rationale: string;
  title: string;
  sourceDigest: string;
};
type UndoPoint = { project: StudioProject; label: string; createdAt: string };
type EpisodeExportState = { running: boolean; completed: number; total: number; current: number; failed: boolean };

const studioHandles = [
  { id: "videoInput", type: "target", dataType: "VIDEO", label: "上游成片" },
  { id: "audioInput", type: "target", dataType: "AUDIO", label: "独立音频" },
  { id: "video", type: "source", dataType: "VIDEO", label: "Tela 成片" },
];

const { id, node, nodeProps, outputs, nodeEvent, ffmpeg, files, ai } = useNode({ label: "Tela 成片", handles: studioHandles });
const flow = useVueFlow();
const studioCache = `assets/${id}/studio`;
const projectFilePath = `${studioCache}/project.json`;
const MIN_CLIP_LENGTH = 0.2;
const clipTones = ["#ffb35a", "#61d4b8", "#7bb9ff", "#e78baf", "#e6d268"];

const emptyProject = (): StudioProject => ({
  schemaVersion: 1,
  clips: [],
  independentAudio: null,
  ignoredVersions: {},
  exports: [],
  episodeSeconds: 60,
  aiModelKey: "",
});

const project = ref<StudioProject>(emptyProject());
const ready = ref(false);
const busy = ref<"" | "import">("");
const exporting = ref(false);
const checkingUpdates = ref(false);
const errorMessage = ref("");
const noticeMessage = ref("");
const saveState = ref<"idle" | "saving" | "saved" | "error">("idle");
const showMaterials = ref(false);
const sourceTab = ref<SourceTab>("canvas");
const materials = ref<Material[]>([]);
const scanning = ref(false);
const canvas = ref<CanvasSnapshot>({ scannedAt: "", nodesTotal: 0, edgesTotal: 0, relations: [], candidates: [], nodeSummaries: [], omittedNodes: 0 });
const canvasScanning = ref(false);
const selectedSources = ref<Record<string, boolean>>({});
const canvasPreviewId = ref("");
const canvasPreviewUrl = ref("");
const canvasImporting = ref(false);
const offered = ref<Record<string, Offer>>({});
const selectedClipId = ref("");
const playhead = ref(0);
const playing = ref(false);
const previewLoading = ref(false);
const loadedClipIndex = ref(-1);
const loadedClipId = ref("");
const previewDimensions = ref({ width: 0, height: 0 });
const exportPercent = ref(0);
const exportError = ref("");
const episodeTargetInput = ref(60);
const episodeState = ref<EpisodeExportState>({ running: false, completed: 0, total: 0, current: 0, failed: false });
const showExports = ref(false);
const undoPoint = ref<UndoPoint | null>(null);
const showAi = ref(false);
const aiModels = ref<AiModel[]>([]);
const aiModelKey = ref("");
const aiLoadingModels = ref(false);
const aiModelError = ref("");
const aiThinking = ref(false);
const aiInput = ref("");
const aiTurns = ref<AiTurn[]>([{ id: "welcome", role: "assistant", text: "我可以先读取当前画布，再给出一份可撤回的采片与分集建议。所有改动都要你确认；我不会改动画布上的上游节点。" }]);
const aiProposal = ref<AiProposal | null>(null);
const aiApplying = ref(false);
const aiChatEl = ref<HTMLElement | null>(null);
const dragFrom = ref<number | null>(null);
const dragOver = ref<number | null>(null);
const trimSide = ref<TrimSide | null>(null);
const playerEl = ref<HTMLVideoElement | null>(null);
const externalAudioEl = ref<HTMLAudioElement | null>(null);
const trimRailEl = ref<HTMLElement | null>(null);

const objectUrls = new Map<string, string>();
let initialized = false;
let projectFileExists = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let writeGeneration = 0;
let completedGeneration = 0;
let projectWrite: Promise<void> = Promise.resolve();
let previewToken = 0;
let rafHandle = 0;
let switchingClip = false;
let loadedAudioPath = "";
let exportController: AbortController | null = null;
let aiController: AbortController | null = null;
let canvasPreviewObjectUrl = "";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const messageOf = (cause: unknown) => cause instanceof Error ? cause.message : String(cause);
const basename = (path: string) => path.split(/[\\/]/).pop() || path;
const stem = (path: string) => basename(path).replace(/\.[^.]+$/, "");
const extOf = (path: string) => (path.match(/\.([a-z0-9]+)$/i)?.[1] || "bin").toLowerCase();
const mimeFor = (path: string) => {
  const ext = extOf(path);
  if (ext === "mp4" || ext === "m4v") return "video/mp4";
  if (ext === "mov") return "video/quicktime";
  if (ext === "webm") return "video/webm";
  if (ext === "wav") return "audio/wav";
  if (ext === "mp3") return "audio/mpeg";
  if (ext === "m4a" || ext === "aac") return "audio/mp4";
  if (ext === "flac") return "audio/flac";
  if (ext === "ogg") return "audio/ogg";
  return "application/octet-stream";
};
const randomId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const roundTime = (value: number) => Math.round(value * 1000) / 1000;
const shortVersion = (version: string) => version.slice(0, 8);
const fmtPrecise = (seconds: number) => `${Number.isFinite(seconds) ? Math.max(0, seconds).toFixed(2) : "0.00"}s`;
const fmtClock = (seconds: number) => {
  const value = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const mins = Math.floor(value / 60);
  return `${String(mins).padStart(2, "0")}:${(value % 60).toFixed(1).padStart(4, "0")}`;
};
const fmtRuler = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const fmtDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "刚刚";
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
};

async function sha256(buffer: ArrayBuffer) {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function normalizeProject(raw: unknown): StudioProject {
  const fallback = emptyProject();
  if (!raw || typeof raw !== "object") return fallback;
  const candidate = raw as Partial<StudioProject>;
  if (candidate.schemaVersion !== 1 || !Array.isArray(candidate.clips)) return fallback;
  const normalized: StudioProject = clone(candidate as StudioProject);
  normalized.independentAudio ||= null;
  normalized.ignoredVersions ||= {};
  normalized.exports ||= [];
  normalized.episodeSeconds = clampNumber(candidate.episodeSeconds, STUDIO_MIN_EPISODE_SECONDS, STUDIO_MAX_EPISODE_SECONDS, 60);
  normalized.aiModelKey = typeof candidate.aiModelKey === "string" ? candidate.aiModelKey : "";
  normalized.clips = normalized.clips.filter(clip => clip && typeof clip.snapshotPath === "string").map(clip => {
    const duration = Math.max(0.02, Number(clip.duration) || 0.02);
    const outPoint = clamp(Number(clip.outPoint) || duration, 0.02, duration);
    return {
      ...clip,
      duration,
      inPoint: clamp(Number(clip.inPoint) || 0, 0, Math.max(0, outPoint - MIN_CLIP_LENGTH)),
      outPoint,
      muted: Boolean(clip.muted),
      archived: Array.isArray(clip.archived) ? clip.archived : [],
      width: Number(clip.width) || 0,
      height: Number(clip.height) || 0,
      fps: Number(clip.fps) || 24,
    };
  });
  if (normalized.independentAudio) {
    normalized.independentAudio.archived ||= [];
    normalized.independentAudio.duration = Number(normalized.independentAudio.duration) || 0;
  }
  return normalized;
}

const clipLength = (clip: Clip) => Math.max(0, clip.outPoint - clip.inPoint);
const totalDuration = computed(() => project.value.clips.reduce((sum, clip) => sum + clipLength(clip), 0));
const episodePlans = computed<EpisodePlan<Clip>[]>(() => planEpisodes(project.value.clips, project.value.episodeSeconds, clip => clip.sourceKey, project.value.clips[0]?.fps || 24));
const episodeSummary = computed(() => {
  if (!episodePlans.value.length) return "加入片段后按目标集长自动拆集";
  if (episodePlans.value.length === 1) return `整片不足一个集长，仍为 1 集 · ${fmtPrecise(totalDuration.value)}`;
  return `${episodePlans.value.length} 集 · ${episodePlans.value.map(plan => fmtPrecise(plan.duration)).join(" / ")}`;
});
const selectedIndex = computed(() => {
  const index = project.value.clips.findIndex(clip => clip.id === selectedClipId.value);
  return index >= 0 ? index : 0;
});
const selectedClip = computed<Clip | null>(() => project.value.clips[selectedIndex.value] || null);
const videoMaterials = computed(() => materials.value.filter(item => item.kind === "video"));
const audioMaterials = computed(() => materials.value.filter(item => item.kind === "audio"));
const allowFirstVideo = computed(() => true);
const saveLabel = computed(() => ({ idle: "工程就绪", saving: "保存中…", saved: "已保存", error: "保存失败" }[saveState.value]));
const previewSizeLabel = computed(() => project.value.clips.length ? `${previewDimensions.value.width || 864}×${previewDimensions.value.height || 480} · ${project.value.clips[0].fps || 24} fps` : "");

const exportDimensions = computed(() => {
  const first = project.value.clips[0];
  return {
    width: Math.max(2, Math.floor((first?.width || 864) / 2) * 2),
    height: Math.max(2, Math.floor((first?.height || 480) / 2) * 2),
    fps: first?.fps || 24,
  };
});
const exportSummary = computed(() => {
  if (!project.value.clips.length) return "等待第一个片段";
  return `${project.value.clips.length} 段 · ${fmtPrecise(totalDuration.value)} · ${exportDimensions.value.width}×${exportDimensions.value.height}`;
});
const exportSubline = computed(() => {
  const lastExport = project.value.exports[0];
  if (lastExport) return `H.264 / AAC · ${lastExport.fps || exportDimensions.value.fps} fps · 上次导出：${lastExport.mode}`;
  const original = project.value.clips.filter(clip => !clip.muted && clip.hasAudio).length;
  const audio = project.value.independentAudio ? "保留原声片段 + 独立音轨" : (original ? "只保留各片段自己的原声" : "全片静音");
  return `H.264 / AAC · ${exportDimensions.value.fps} fps · ${audio}`;
});

const isIgnored = (offer: Offer) => project.value.ignoredVersions[offer.sourceKey] === offer.versionId;
const pendingOffers = computed(() => Object.values(offered.value).filter(offer => !isIgnored(offer)));
const incomingCandidates = computed(() => pendingOffers.value.filter(offer => offer.kind === "video" && !project.value.clips.some(clip => clip.sourceKey === offer.sourceKey)));
const hasExistingForOffer = (offer: Offer) => offer.kind === "video"
  ? project.value.clips.some(clip => clip.sourceKey === offer.sourceKey)
  : Boolean(project.value.independentAudio);
const offerTitle = (offer: Offer) => hasExistingForOffer(offer)
  ? `「${offer.name}」有新版本`
  : `发现可编排的${offer.kind === "video" ? "视频" : "音频"}`;
const offerDetail = (offer: Offer) => hasExistingForOffer(offer)
  ? `旧快照和当前成片保持不变；确认后才切换到这个版本（${shortVersion(offer.versionId)}）。`
  : `${shortVersion(offer.versionId)} · ${(offer.size / 1048576).toFixed(2)} MiB · 尚未加入工程`;
const offerActionLabel = (offer: Offer) => {
  if (offer.kind === "audio") return project.value.independentAudio ? "替换音轨" : "设为音轨";
  return hasExistingForOffer(offer) ? "确认替换新版" : "接入片段";
};

const rulerMarks = computed(() => {
  const total = totalDuration.value;
  return [0, 1, 2, 3, 4, 5].map(index => ({ pct: index * 20, time: total * index / 5 }));
});
const clipFlex = (clip: Clip) => Math.max(0.7, Math.min(3, clipLength(clip) / 1.5));
const trimPercent = (seconds: number) => {
  const clip = selectedClip.value;
  if (!clip || clip.duration <= 0) return 0;
  return clamp(seconds / clip.duration * 100, 0, 100);
};

async function ensureObjectUrl(path: string, mimeType: string) {
  const cached = objectUrls.get(path);
  if (cached) return cached;
  const buffer = await files.getWorkspaceFiles().read(path);
  const url = URL.createObjectURL(new Blob([buffer], { type: mimeType || mimeFor(path) }));
  objectUrls.set(path, url);
  return url;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(label)), ms); }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function parseFrameRate(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
  if (typeof value !== "string") return 24;
  const [top, bottom] = value.split("/").map(Number);
  if (Number.isFinite(top) && Number.isFinite(bottom) && bottom > 0) return top / bottom;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 24;
}

function describeProbeError(cause: unknown) {
  const raw = messageOf(cause);
  if (raw === "读取媒体信息超时") return raw;
  if (/Invalid data found|moov atom not found|Invalid NAL|Error while decoding|could not find codec|not a valid/i.test(raw)) {
    return "媒体文件已损坏，或不是受支持的编码格式";
  }
  if (/No such file|Permission denied|can't open/i.test(raw)) return "媒体源文件不存在或无法读取";
  return "无法读取媒体信息，请确认文件编码受支持";
}

function describeExportError(cause: unknown) {
  const raw = messageOf(cause);
  if (raw === "导出完成但结果无法读取") return raw;
  if (/Invalid data found|moov atom not found|Invalid NAL|Error while decoding|could not find codec/i.test(raw)) {
    return "冻结的媒体文件已损坏或无法解码，请重新加入该素材";
  }
  if (/No such file or directory|Error opening input file.*No such file|ENOENT/i.test(raw)) {
    return "有冻结的媒体文件已丢失，请检查工作区文件完整性";
  }
  if (/Unknown encoder|could not find encoder|Encoder .* not found/i.test(raw)) {
    return "当前 FFmpeg 缺少所需的视频编码器";
  }
  if (/No such filter|Filter .* not found/i.test(raw)) {
    return "当前 FFmpeg 缺少所需的媒体处理滤镜";
  }
  if (/No space left on device|ENOSPC/i.test(raw)) {
    return "导出磁盘空间不足";
  }
  if (/Permission denied|EACCES|EPERM/i.test(raw)) {
    return "无法写入成片，请检查工作区或磁盘权限";
  }
  return "FFmpeg 未能完成出片，请检查冻结素材是否完整以及编码器和磁盘空间";
}

async function probeMedia(path: string, kind: "video" | "audio") {
  const factory = await ffmpeg();
  const info = await new Promise<Record<string, any>>((resolve, reject) => {
    let done = false;
    const finish = (error: Error | null, value?: Record<string, any>) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (error) reject(new Error(describeProbeError(error)));
      else resolve(value || {});
    };
    const timer = setTimeout(() => finish(new Error("读取媒体信息超时")), 30000);
    try {
      factory.ffprobe(path, (cause: Error | null, value: Record<string, any>) => finish(cause, value));
    } catch (cause) {
      finish(cause as Error);
    }
  });
  const streams = Array.isArray(info.streams) ? info.streams : [];
  const formatDuration = Number(info.format?.duration) || 0;
  if (kind === "audio") {
    const audio = streams.find((stream: any) => stream.codec_type === "audio");
    const duration = Number(audio?.duration) || formatDuration;
    if (!audio || !(duration > 0)) throw new Error("这个文件里没有可用的音频轨");
    return { duration, width: 0, height: 0, fps: 0, hasAudio: true };
  }
  const video = streams.find((stream: any) => stream.codec_type === "video");
  const duration = formatDuration || Number(video?.duration) || 0;
  if (!video || !(duration > 0)) throw new Error("这个文件里没有可用的画面");
  const width = Number(video.width) || 0;
  const height = Number(video.height) || 0;
  if (!(width > 0) || !(height > 0)) throw new Error("没有读到视频尺寸");
  return {
    duration,
    width,
    height,
    fps: parseFrameRate(video.avg_frame_rate || video.r_frame_rate),
    hasAudio: streams.some((stream: any) => stream.codec_type === "audio"),
  };
}

function syncNodeData() {
  node.data.studioProject = clone(project.value);
}

function scheduleProjectSave() {
  if (!initialized) return;
  syncNodeData();
  saveState.value = "saving";
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void queueProjectWrite().catch(() => {});
  }, 180);
}

function queueProjectWrite() {
  if (!initialized) return Promise.resolve();
  syncNodeData();
  const snapshot = clone(project.value);
  const generation = ++writeGeneration;
  const ws = files.getWorkspaceFiles();
  const task = projectWrite.catch(() => undefined).then(async () => {
    if (!projectFileExists) {
      try {
        await ws.writeJson(projectFilePath, snapshot, true);
        projectFileExists = true;
      } catch (cause) {
        try {
          await ws.readJson(projectFilePath);
          await ws.writeJson(projectFilePath, snapshot);
          projectFileExists = true;
        } catch {
          throw cause;
        }
      }
    } else {
      await ws.writeJson(projectFilePath, snapshot);
    }
    completedGeneration = generation;
    if (completedGeneration >= writeGeneration) saveState.value = "saved";
  }).catch(cause => {
    saveState.value = "error";
    errorMessage.value = `工程保存失败：${messageOf(cause)}`;
    throw cause;
  });
  projectWrite = task.then(() => undefined, () => undefined);
  return task;
}

async function flushProject() {
  if (!initialized) return;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  await queueProjectWrite();
}

const existingCanvasSourceKeys = computed(() => new Set([
  ...project.value.clips.map(clip => clip.sourceKey),
  ...(project.value.independentAudio ? [project.value.independentAudio.sourceKey] : []),
]));
const canvasCandidates = computed(() => canvas.value.candidates);
const selectedCanvasVideos = computed(() => canvasCandidates.value.filter(candidate => candidate.kind === "video" && selectedSources.value[candidate.id] && !existingCanvasSourceKeys.value.has(candidate.id)));
const selectedCanvasAudio = computed(() => canvasCandidates.value.find(candidate => candidate.kind === "audio" && selectedSources.value[candidate.id]) || null);
const selectedCanvasCount = computed(() => selectedCanvasVideos.value.length + (selectedCanvasAudio.value ? 1 : 0));
const canvasVideoCandidates = computed(() => canvasCandidates.value.filter(candidate => candidate.kind === "video"));
const canvasAudioCandidates = computed(() => canvasCandidates.value.filter(candidate => candidate.kind === "audio"));
const selectableCanvasCandidates = computed(() => canvasCandidates.value.filter(candidate => !existingCanvasSourceKeys.value.has(candidate.id)));
const selectableCanvasVideos = computed(() => canvasVideoCandidates.value.filter(candidate => !existingCanvasSourceKeys.value.has(candidate.id)));
const allCanvasSelected = computed(() => selectableCanvasVideos.value.length > 0 && selectableCanvasVideos.value.every(candidate => selectedSources.value[candidate.id]));
const canvasPreviewCandidate = computed(() => canvasCandidates.value.find(candidate => candidate.id === canvasPreviewId.value) || null);
const canvasSignature = computed(() => canvas.value.candidates.map(candidate => `${candidate.id}|${candidate.url}|${candidate.kind}`).join("\n"));
const selectedAiModel = computed(() => aiModels.value.find(model => `${model.providerId}::${model.modelId}` === aiModelKey.value) || null);
const aiProposalStale = computed(() => Boolean(aiProposal.value && aiProposal.value.sourceDigest !== canvasSignature.value));

function nodesInFlow() {
  const value: any = (flow as any).getNodes;
  return (value && typeof value === "object" && "value" in value ? value.value : value) || [];
}

function edgesInFlow() {
  const value: any = (flow as any).getEdges;
  return (value && typeof value === "object" && "value" in value ? value.value : value) || [];
}

function refreshCanvasSnapshot(resetSelection = true) {
  canvas.value = snapshotCanvas(nodesInFlow(), edgesInFlow(), id);
  if (resetSelection) {
    selectedSources.value = Object.fromEntries(canvas.value.candidates
      .filter(candidate => !existingCanvasSourceKeys.value.has(candidate.id))
      .map(candidate => [candidate.id, true]));
    if (canvasPreviewId.value && !canvas.value.candidates.some(candidate => candidate.id === canvasPreviewId.value)) {
      canvasPreviewId.value = "";
      canvasPreviewUrl.value = "";
    }
  }
}

async function scanCanvas(resetSelection = true) {
  if (canvasScanning.value) return;
  canvasScanning.value = true;
  try {
    refreshCanvasSnapshot(resetSelection);
  } catch (cause) {
    errorMessage.value = `读取画布节点失败：${messageOf(cause)}`;
  } finally {
    canvasScanning.value = false;
  }
}

function openSourcePanel(tab: SourceTab) {
  if (exporting.value || episodeState.value.running) return;
  if (showMaterials.value && sourceTab.value === tab) {
    showMaterials.value = false;
    return;
  }
  showAi.value = false;
  showExports.value = false;
  sourceTab.value = tab;
  showMaterials.value = true;
  if (tab === "canvas") void scanCanvas(true);
  else void scanMaterials();
}

function toggleMaterials() {
  openSourcePanel("workspace");
}

function toggleCanvasPanel() {
  openSourcePanel("canvas");
}

function switchSourceTab(tab: SourceTab) {
  if (exporting.value || episodeState.value.running) return;
  showAi.value = false;
  showExports.value = false;
  showMaterials.value = true;
  if (sourceTab.value === tab && (tab === "workspace" ? materials.value.length : canvas.value.scannedAt)) return;
  sourceTab.value = tab;
  if (tab === "canvas") void scanCanvas(true);
  else void scanMaterials();
}

function applyEpisodeTarget() {
  if (exporting.value || episodeState.value.running) {
    episodeTargetInput.value = project.value.episodeSeconds;
    return;
  }
  project.value.episodeSeconds = Math.round(clampNumber(episodeTargetInput.value, STUDIO_MIN_EPISODE_SECONDS, STUDIO_MAX_EPISODE_SECONDS, 60));
  episodeTargetInput.value = project.value.episodeSeconds;
}

function onEpisodeInput(event: Event) {
  episodeTargetInput.value = Number((event.target as HTMLInputElement).value);
}

async function loadAiModels() {
  if (aiLoadingModels.value) return;
  aiLoadingModels.value = true;
  aiModelError.value = "";
  try {
    const models = await ai.getModels();
    aiModels.value = (models || []).map(model => ({
      providerId: model.providerId,
      modelId: model.modelId,
      label: model.label,
      providerLabel: model.providerLabel,
    }));
    const rememberedKey = aiModelKey.value || project.value.aiModelKey;
    const keyExists = aiModels.value.some(model => `${model.providerId}::${model.modelId}` === rememberedKey);
    const chosen = keyExists ? rememberedKey : (aiModels.value[0] ? `${aiModels.value[0].providerId}::${aiModels.value[0].modelId}` : "");
    aiModelKey.value = chosen;
    project.value.aiModelKey = chosen;
    if (!aiModels.value.length) aiModelError.value = "当前没有可用的对话模型。请先在 Toonflow 的供应商设置中配置并启用一个语言模型。";
  } catch (cause) {
    aiModelError.value = `读取对话模型失败：${messageOf(cause)}`;
  } finally {
    aiLoadingModels.value = false;
  }
}

function rememberAiModel() {
  project.value.aiModelKey = aiModelKey.value;
  aiModelError.value = "";
}

function toggleAiPanel() {
  if (showAi.value) {
    cancelAi();
    showAi.value = false;
    return;
  }
  showAi.value = true;
  showMaterials.value = false;
  showExports.value = false;
  void scanCanvas(false);
  void loadAiModels();
}

function toggleExportsPanel() {
  if (exporting.value || episodeState.value.running) return;
  showExports.value = !showExports.value;
  if (showExports.value) {
    showMaterials.value = false;
    showAi.value = false;
  }
}

function cancelAi() {
  if (aiController) aiController.abort();
}

function proposedSelection(args: Record<string, unknown>) {
  const ids = Array.isArray(args.videoIds) ? args.videoIds.map(String) : [];
  const audioId = typeof args.audioId === "string" && args.audioId.trim() ? args.audioId.trim() : null;
  refreshCanvasSnapshot(false);
  const selection = describeProposalSelection(ids, canvasCandidates.value, existingCanvasSourceKeys.value, audioId);
  if (selection.unknown.length) throw new Error(`画布里找不到这些视频输出：${selection.unknown.join(", ")}`);
  if (audioId && !selection.audio) {
    const found = canvasCandidates.value.find(candidate => candidate.id === audioId);
    throw new Error(found ? "audioId 指向的不是可用的音频输出" : `画布里找不到这条音频输出：${audioId}`);
  }
  if (!selection.newVideos.length && !selection.audio) throw new Error("没有可以新采集的视频或音频；请不要提交已经在工程里的素材");
  const seconds = Math.round(clampNumber(args.episodeSeconds, STUDIO_MIN_EPISODE_SECONDS, STUDIO_MAX_EPISODE_SECONDS, project.value.episodeSeconds));
  const proposal: AiProposal = {
    id: randomId(),
    selectedIds: selection.newVideos.map(candidate => candidate.id),
    selectedNames: selection.newVideos.map(candidate => candidate.label),
    audioId: selection.audio?.id || null,
    audioName: selection.audio?.label || "",
    episodeSeconds: seconds,
    rationale: String(args.rationale || "").trim().slice(0, 1200),
    title: String(args.title || "AI 采片建议").trim().slice(0, 80),
    sourceDigest: canvasSignature.value,
  };
  aiProposal.value = proposal;
  return {
    status: "awaiting_user_confirmation",
    title: proposal.title,
    videos: selection.newVideos.map(candidate => ({ id: candidate.id, label: candidate.label })),
    audio: selection.audio ? { id: selection.audio.id, label: selection.audio.label } : null,
    episodeSeconds: seconds,
  };
}

const aiTools = [
  {
    name: "inspectCanvas",
    description: "读取当前 Toonflow 画布的实时快照，包括所有可识别节点摘要、可用的视频与音频输出、节点位置和连线。任何采片建议都必须使用这里返回的真实 id。",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    execute: () => {
      refreshCanvasSnapshot(false);
      return canvas.value;
    },
  },
  {
    name: "inspectProject",
    description: "读取 Tela Studio 里已经冻结的片段、顺序、是否静音、独立音轨、当前每集秒数和最近导出记录。",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({
      episodeSeconds: project.value.episodeSeconds,
      clips: project.value.clips.map(clip => ({
        name: clip.name, sourceKey: clip.sourceKey, duration: clipLength(clip), originalDuration: clip.duration,
        muted: clip.muted, hasAudio: clip.hasAudio,
      })),
      independentAudio: project.value.independentAudio?.label || null,
      recentExports: project.value.exports.slice(0, 8).map(record => ({ mode: record.mode, path: record.path, duration: record.totalDuration })),
    }),
  },
  {
    name: "proposeCollection",
    description: "提交一份等待用户确认的采片提案。不要假装已经修改工程；只有用户点击采纳后前端才会冻结文件并加入片段。可同时建议每集秒数。",
    parameters: {
      type: "object",
      properties: {
        videoIds: { type: "array", items: { type: "string" }, description: "从 inspectCanvas 的 candidates 中选择要按顺序加入的、kind 为 video 的 id。" },
        audioId: { type: "string", description: "可选：inspectCanvas 返回的一个 kind 为 audio 的 id；空字符串表示不用独立音轨。" },
        episodeSeconds: { type: "number", minimum: STUDIO_MIN_EPISODE_SECONDS, maximum: STUDIO_MAX_EPISODE_SECONDS, description: "建议的每集秒数。" },
        title: { type: "string", description: "给这次采片建议的短标题。" },
        rationale: { type: "string", description: "用简短中文说明为什么按这个顺序选这些视频、是否加独立音轨、为什么建议这个集长；只根据看到的节点信息，不要编造内容。" },
      },
      required: ["videoIds", "episodeSeconds", "title", "rationale"],
      additionalProperties: false,
    },
    execute: (args: Record<string, unknown>) => proposedSelection(args),
  },
];

async function sendAiMessage() {
  const text = aiInput.value.trim();
  if (!text || aiThinking.value) return;
  if (!aiModels.value.length) await loadAiModels();
  const model = selectedAiModel.value;
  if (!model) {
    aiModelError.value ||= "当前没有可用的对话模型，无法发送。";
    return;
  }
  const history = aiTurns.value.slice(-8).filter(turn => turn.role !== "note" && turn.text && turn.id !== "welcome");
  // A new question starts a new proposal context. Do not leave a previous
  // suggestion actionable if this request fails or returns none.
  aiProposal.value = null;
  aiModelError.value = "";
  aiInput.value = "";
  aiTurns.value.push({ id: randomId(), role: "user", text });
  aiTurns.value.push({ id: randomId(), role: "assistant", text: "", notice: "正在读取画布…" });
  const turn = aiTurns.value[aiTurns.value.length - 1];
  aiThinking.value = true;
  aiController = new AbortController();
  refreshCanvasSnapshot(false);
  await nextTick();
  if (aiChatEl.value) aiChatEl.value.scrollTop = aiChatEl.value.scrollHeight;
  const systemPrompt = [
    "你是 Tela Studio 的制片助理，工作在当前 Toonflow 画布内。你的职责是帮助用户从画布上已经完成的上游成片里挑选素材，整理成可继续手工调整的粗剪采片提案。你不能调用模型生成新素材，也不能修改 Toonflow 节点。",
    "必须先调用 inspectCanvas 查看真实节点；需要避免重复采集时调用 inspectProject。只依据工具返回的信息，绝不编造节点、id、时长或画面内容。",
    "挑选时以视频节点的自然编号及名称顺序为主；如用户另有顺序要求须遵从。只有画布里明确存在的音频输出才能作为独立音轨。每集秒数必须在 5 到 3600 之间。",
    "用户要采片时必须调用 proposeCollection 提交提案；该工具只生成待确认建议，不会改动工程。工具返回后，用简短中文告诉用户你建议了什么以及需要在提案卡里点“采纳并采集”。不要声称已经加入片段或已经导出。",
  ].join("\n");
  const transcript = history.length ? `此前对话（仅供参考）：\n${history.map(item => `${item.role === "user" ? "用户" : "助理"}：${item.text}`).join("\n")}\n\n` : "";
  try {
    const result = await ai.generate({
      providerId: model.providerId,
      modelId: model.modelId,
      prompt: `${transcript}用户的新消息：${text}`,
      systemPrompt,
      tools: aiTools,
      signal: aiController.signal,
      onEvent: (event: any) => {
        if (event.type === "text") {
          turn.notice = "";
          turn.text += event.delta;
        } else if (event.type === "toolStart") {
          turn.notice = event.name === "inspectCanvas" ? "正在查看画布节点…" : event.name === "inspectProject" ? "正在核对已经采集的工程…" : "正在整理采片提案…";
        } else if (event.type === "toolEnd") {
          turn.notice = event.isError ? "工具没有接受这次请求，正在调整…" : "已读到工具结果，继续整理…";
        }
        if (aiChatEl.value) aiChatEl.value.scrollTop = aiChatEl.value.scrollHeight;
      },
    });
    const answer = String(result?.text || "").trim();
    turn.text = answer || (aiProposal.value ? "我整理了一份采片建议，请在下方提案卡中确认。" : "这次没有得到文字回复。");
    turn.notice = "";
  } catch (cause) {
    turn.notice = "";
    turn.text = aiController?.signal.aborted ? "已停止这次回答。" : `这次没有完成：${messageOf(cause)}`;
  } finally {
    aiThinking.value = false;
    aiController = null;
  }
}

async function applyAiProposal() {
  const proposal = aiProposal.value;
  if (!proposal || aiApplying.value || exporting.value || episodeState.value.running) return;
  refreshCanvasSnapshot(false);
  if (aiProposalStale.value) {
    aiModelError.value = "画布的可采集输出在建议生成后发生了变化，请让 AI 重新检查当前画布。";
    return;
  }
  const selection = describeProposalSelection(proposal.selectedIds, canvasCandidates.value, existingCanvasSourceKeys.value, proposal.audioId);
  if (selection.unknown.length) {
    aiModelError.value = "这份建议引用了当前画布已不存在的输出，请重新生成。";
    return;
  }
  if (!selection.newVideos.length && !selection.audio) {
    aiModelError.value = "建议里的素材已经都在工程中，无需重复采集。";
    return;
  }
  const before = clone(project.value);
  aiApplying.value = true;
  errorMessage.value = "";
  const nextSelected: Record<string, boolean> = {};
  for (const candidate of selection.newVideos) nextSelected[candidate.id] = true;
  if (selection.audio) nextSelected[selection.audio.id] = true;
  selectedSources.value = nextSelected;
  try {
    const imported = await importSelectedCanvas(proposal.selectedIds);
    if (imported > 0) {
      undoPoint.value = { project: before, label: `采纳 AI 建议「${proposal.title}」`, createdAt: new Date().toISOString() };
      project.value.episodeSeconds = proposal.episodeSeconds;
      episodeTargetInput.value = proposal.episodeSeconds;
      aiProposal.value = null;
      aiModelError.value = "";
      aiTurns.value.push({ id: randomId(), role: "note", text: `已采纳${proposal.title}：采集 ${imported} 项，每集 ${proposal.episodeSeconds} 秒。之后的裁剪和排序由你继续调整；AI 面板的撤销会回到采纳前并覆盖之后的手动改动。` });
    }
  } finally {
    aiApplying.value = false;
  }
}

function discardAiProposal() {
  aiProposal.value = null;
  aiModelError.value = "";
}

async function undoLastAi() {
  if (!undoPoint.value || exporting.value || aiApplying.value || episodeState.value.running) return;
  pausePlayback();
  project.value = clone(undoPoint.value.project);
  const label = undoPoint.value.label;
  undoPoint.value = null;
  selectedClipId.value = project.value.clips[0]?.id || "";
  episodeTargetInput.value = project.value.episodeSeconds;
  loadedAudioPath = "";
  playhead.value = 0;
  if (!project.value.clips.length) {
    previewToken += 1;
    loadedClipId.value = "";
    loadedClipIndex.value = -1;
    previewDimensions.value = { width: 0, height: 0 };
    if (playerEl.value) {
      playerEl.value.removeAttribute("src");
      playerEl.value.load();
    }
  } else {
    await nextTick();
    await renderPreviewAt(0, false);
  }
  noticeMessage.value = `已撤销${label}，工程已回到采纳前的样子。`;
}

function toggleCanvasCandidate(candidate: CanvasCandidate, checked: boolean) {
  if (candidate.kind === "audio") {
    const next: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(selectedSources.value)) if (canvas.value.candidates.find(item => item.id === key)?.kind === "video") next[key] = value;
    if (checked) next[candidate.id] = true;
    selectedSources.value = next;
    return;
  }
  selectedSources.value = { ...selectedSources.value, [candidate.id]: checked };
}

function onCanvasCandidateChange(candidate: CanvasCandidate, event: Event) {
  toggleCanvasCandidate(candidate, (event.target as HTMLInputElement).checked);
}

function toggleAllCanvasCandidates(checked: boolean) {
  const next: Record<string, boolean> = {};
  for (const candidate of selectableCanvasCandidates.value) {
    if (candidate.kind === "video") next[candidate.id] = checked;
  }
  if (selectedCanvasAudio.value) next[selectedCanvasAudio.value.id] = true;
  selectedSources.value = next;
}

function closeCanvasPreview() {
  canvasPreviewId.value = "";
  canvasPreviewUrl.value = "";
}

async function previewCanvasCandidate(candidate: CanvasCandidate) {
  canvasPreviewId.value = candidate.id;
  canvasPreviewUrl.value = "";
  try {
    canvasPreviewUrl.value = await ensureObjectUrl(candidate.url, candidate.mimeType);
  } catch (cause) {
    canvasPreviewUrl.value = "";
    errorMessage.value = `预览素材失败：${messageOf(cause)}`;
  }
}

function offerFromCanvas(candidate: CanvasCandidate, digest: string, mimeType: string, size = 0): Offer {
  return {
    sourceKey: candidate.id,
    kind: candidate.kind,
    url: candidate.url,
    name: candidate.label || stemOf(candidate.fileName),
    mimeType,
    versionId: digest,
    size,
    detectedAt: new Date().toISOString(),
  };
}

async function importSelectedCanvas(orderedIds: string[] = []): Promise<number> {
  if (canvasImporting.value || exporting.value || busy.value === "import" || episodeState.value.running) return 0;
  refreshCanvasSnapshot(false);
  const ordered = [...new Set(orderedIds)];
  const selectedVideos = ordered.length
    ? ordered.map(candidateId => canvasCandidates.value.find(candidate => candidate.id === candidateId))
      .filter((candidate): candidate is CanvasCandidate => Boolean(candidate && candidate.kind === "video" && selectedSources.value[candidate.id] && !existingCanvasSourceKeys.value.has(candidate.id)))
    : selectedCanvasVideos.value;
  const ids = selectedVideos.map(candidate => candidate.id);
  const audioCandidate = selectedCanvasAudio.value;
  if (!ids.length && !audioCandidate) {
    noticeMessage.value = "先勾选要采集到工程的视频或音频。";
    return 0;
  }
  pausePlayback();
  canvasImporting.value = true;
  errorMessage.value = "";
  const createdClips: Clip[] = [];
  let createdAudio: IndependentAudio | null = null;
  let audioArchived: ArchivedVersion[] = [];
  let existingAudio: IndependentAudio | null = null;
  try {
    for (const candidate of selectedVideos) {
      if (existingCanvasSourceKeys.value.has(candidate.id)) continue;
      const frozen = await freezeSource(candidate.url, "video", "", candidate.label);
      const offer = offerFromCanvas(candidate, frozen.digest, frozen.mimeType);
      const clip = makeClip(offer, frozen);
      clip.name = candidate.label || stemOf(candidate.fileName) || clip.name;
      createdClips.push(clip);
    }
    if (audioCandidate && !existingCanvasSourceKeys.value.has(audioCandidate.id)) {
      const frozen = await freezeSource(audioCandidate.url, "audio", "", audioCandidate.label);
      existingAudio = project.value.independentAudio;
      audioArchived = existingAudio ? [...existingAudio.archived, {
        versionId: existingAudio.versionId,
        capturedAt: existingAudio.capturedAt,
        snapshotPath: existingAudio.snapshotPath,
        sourceUrl: existingAudio.sourceUrl,
      }] : [];
      createdAudio = {
        id: existingAudio?.id || randomId(),
        label: audioCandidate.label || stemOf(audioCandidate.fileName),
        sourceKey: audioCandidate.id,
        sourceUrl: audioCandidate.url,
        versionId: frozen.digest,
        capturedAt: new Date().toISOString(),
        snapshotPath: frozen.snapshotPath,
        mimeType: frozen.mimeType,
        duration: frozen.probed.duration,
        archived: audioArchived,
      };
    }
    if (!createdClips.length && !createdAudio) {
      noticeMessage.value = "勾选的素材已经在工程里；没有重复冻结。";
      refreshCanvasSnapshot(true);
      return 0;
    }
    if (createdClips.length) project.value.clips.push(...createdClips);
    if (createdAudio) project.value.independentAudio = createdAudio;
    selectedClipId.value = createdClips[0]?.id || project.value.clips[0]?.id || "";
    const index = Math.max(0, project.value.clips.findIndex(clip => clip.id === selectedClipId.value));
    showMaterials.value = false;
    refreshCanvasSnapshot(false);
    noticeMessage.value = `已从当前画布采集 ${createdClips.length} 段${createdAudio ? " + 独立音轨" : ""}；源版本已冻结，可继续手动调整。`;
    await nextTick();
    await renderPreviewAt(timelineStart(index), false);
    return createdClips.length + (createdAudio ? 1 : 0);
  } catch (cause) {
    errorMessage.value = `画布采集失败：${messageOf(cause)}`;
    return 0;
  } finally {
    canvasImporting.value = false;
  }
}

async function scanMaterials() {
  if (scanning.value) return;
  scanning.value = true;
  const ws = files.getWorkspaceFiles();
  const found: Material[] = [];
  const seen = new Set<string>();
  const skipDeep = new Set(["assets", "backups", ".git", "node_modules", "plugins"]);
  const walk = async (directory: string, depth: number) => {
    if (depth > 3 || found.length >= 120) return;
    let payload: any;
    try {
      payload = await ws.list(directory);
    } catch {
      return;
    }
    for (const entry of payload.entries || []) {
      if (found.length >= 120) break;
      if (!entry?.name || entry.name.startsWith(".")) continue;
      if (entry.type === "directory") {
        if (directory === "assets" || skipDeep.has(entry.name) || entry.path.startsWith(`assets/${id}/`)) continue;
        await walk(entry.path, depth + 1);
        continue;
      }
      if (entry.path.startsWith(`assets/${id}/`)) continue;
      const ext = extOf(entry.name);
      const kind = ["mp4", "m4v", "mov", "webm"].includes(ext) ? "video" : (["wav", "mp3", "m4a", "aac", "flac", "ogg"].includes(ext) ? "audio" : null);
      if (!kind || seen.has(entry.path)) continue;
      seen.add(entry.path);
      found.push({ path: entry.path, name: entry.name, kind });
    }
  };
  try {
    await walk("", 0);
    materials.value = found;
    await checkWorkspaceOffers();
  } catch (cause) {
    errorMessage.value = `读取工作区素材失败：${messageOf(cause)}`;
  } finally {
    scanning.value = false;
  }
}

async function inspectIncoming(kind: "video" | "audio", values: any[] | any) {
  if (!initialized) return;
  const list = Array.isArray(values) ? values : [values];
  const ws = files.getWorkspaceFiles();
  for (const item of list) {
    const url = item?.value?.url;
    if (typeof url !== "string" || !url) continue;
    const sourceKey = `node:${item.source || "upstream"}:${item.sourceHandle || (kind === "video" ? "video" : "audio")}`;
    try {
      const buffer = await ws.read(url);
      const size = buffer.byteLength;
      const digest = await sha256(buffer);
      if (project.value.ignoredVersions[sourceKey] === digest) continue;
      const identicalVideo = kind === "video" && project.value.clips.some(clip => clip.sourceKey === sourceKey && clip.versionId === digest);
      const identicalAudio = kind === "audio" && project.value.independentAudio?.sourceKey === sourceKey && project.value.independentAudio.versionId === digest;
      if (identicalVideo || identicalAudio) continue;
      const old = offered.value[sourceKey];
      if (old && old.versionId === digest) continue;
      offered.value = {
        ...offered.value,
        [sourceKey]: {
          sourceKey,
          kind,
          url,
          name: basename(url),
          mimeType: item.value.mimeType || mimeFor(url),
          versionId: digest,
          size,
          detectedAt: new Date().toISOString(),
        },
      };
    } catch (cause) {
      noticeMessage.value = `有上游素材暂时无法读取：${messageOf(cause)}`;
    }
  }
}

async function checkWorkspaceOffers() {
  const ws = files.getWorkspaceFiles();
  const sources = new Map<string, { kind: "video" | "audio"; name: string; mimeType: string; versions: Set<string> }>();
  for (const clip of project.value.clips) {
    if (!clip.sourceKey.startsWith("workspace:")) continue;
    const item = sources.get(clip.sourceKey) || { kind: "video" as const, name: clip.name, mimeType: clip.mimeType, versions: new Set<string>() };
    item.versions.add(clip.versionId);
    sources.set(clip.sourceKey, item);
  }
  const audio = project.value.independentAudio;
  if (audio?.sourceKey.startsWith("workspace:")) {
    const item = sources.get(audio.sourceKey) || { kind: "audio" as const, name: audio.label, mimeType: audio.mimeType, versions: new Set<string>() };
    item.versions.add(audio.versionId);
    sources.set(audio.sourceKey, item);
  }
  for (const [sourceKey, source] of sources) {
    const url = sourceKey.slice("workspace:".length);
    try {
      const buffer = await ws.read(url);
      const digest = await sha256(buffer);
      if (source.versions.has(digest)) {
        if (offered.value[sourceKey]?.versionId !== digest) {
          const next = { ...offered.value };
          delete next[sourceKey];
          offered.value = next;
        }
        continue;
      }
      if (project.value.ignoredVersions[sourceKey] === digest) continue;
      offered.value = {
        ...offered.value,
        [sourceKey]: {
          sourceKey,
          kind: source.kind,
          url,
          name: basename(url),
          mimeType: source.mimeType,
          versionId: digest,
          size: buffer.byteLength,
          detectedAt: new Date().toISOString(),
        },
      };
    } catch {
      // The frozen snapshot remains editable when a workspace source was moved away.
    }
  }
}

async function checkUpdates() {
  if (checkingUpdates.value) return;
  checkingUpdates.value = true;
  try {
    await checkWorkspaceOffers();
    noticeMessage.value = pendingOffers.value.length ? `发现 ${pendingOffers.value.length} 项变化；旧成片尚未改动。` : "没有发现比当前快照更新的版本。";
  } catch (cause) {
    errorMessage.value = `检查更新失败：${messageOf(cause)}`;
  } finally {
    checkingUpdates.value = false;
  }
}

function ignoreOffer(offer: Offer) {
  project.value.ignoredVersions[offer.sourceKey] = offer.versionId;
  const next = { ...offered.value };
  delete next[offer.sourceKey];
  offered.value = next;
  noticeMessage.value = "已保留旧版本；以后发现不同摘要的新版仍会再次提醒。";
}

async function freezeSource(url: string, kind: "video" | "audio", expectedVersion: string, label: string) {
  if (busy.value === "import") throw new Error("上一步导入还没完成，请稍候");
  busy.value = "import";
  try {
    const ws = files.getWorkspaceFiles();
    const buffer = await ws.read(url);
    const digest = await sha256(buffer);
    if (expectedVersion && digest !== expectedVersion) throw new Error("源文件在确认前又发生了变化，请关闭提示后重新检查更新");
    const probed = await probeMedia(url, kind);
    const extension = kind === "video" ? ["mp4", "m4v", "mov", "webm"].includes(extOf(url)) ? extOf(url) : "mp4" : ["wav", "mp3", "m4a", "aac", "flac", "ogg"].includes(extOf(url)) ? extOf(url) : "wav";
    const snapshotPath = `${studioCache}/frozen-${kind}-${randomId()}.${extension}`;
    await ws.write(snapshotPath, buffer, true);
    return { snapshotPath, digest, probed, mimeType: mimeFor(snapshotPath), label };
  } finally {
    busy.value = "";
  }
}

function makeClip(offer: Offer, frozen: Awaited<ReturnType<typeof freezeSource>>): Clip {
  return {
    id: randomId(),
    name: stem(offer.name) || `片段 ${project.value.clips.length + 1}`,
    sourceKey: offer.sourceKey,
    sourceUrl: offer.url,
    versionId: frozen.digest,
    capturedAt: new Date().toISOString(),
    snapshotPath: frozen.snapshotPath,
    mimeType: frozen.mimeType,
    duration: frozen.probed.duration,
    width: frozen.probed.width,
    height: frozen.probed.height,
    fps: frozen.probed.fps,
    hasAudio: frozen.probed.hasAudio,
    inPoint: 0,
    outPoint: frozen.probed.duration,
    muted: false,
    archived: [],
  };
}

async function acceptOffer(offer: Offer) {
  if (exporting.value) return;
  pausePlayback();
  try {
    if (offer.kind === "audio") {
      const frozen = await freezeSource(offer.url, "audio", offer.versionId, stem(offer.name));
      const previous = project.value.independentAudio;
      const archived = previous ? [...previous.archived, {
        versionId: previous.versionId,
        capturedAt: previous.capturedAt,
        snapshotPath: previous.snapshotPath,
        sourceUrl: previous.sourceUrl,
      }] : [];
      project.value.independentAudio = {
        id: previous?.id || randomId(),
        label: stem(offer.name),
        sourceKey: offer.sourceKey,
        sourceUrl: offer.url,
        versionId: frozen.digest,
        capturedAt: new Date().toISOString(),
        snapshotPath: frozen.snapshotPath,
        mimeType: frozen.mimeType,
        duration: frozen.probed.duration,
        archived,
      };
      loadedAudioPath = "";
      noticeMessage.value = previous ? "已切换到新音轨；旧音频快照保留在工程记录里。" : "已加入独立音轨，原有片段对白仍按各段选择保留或静音。";
    } else {
      const existing = project.value.clips.filter(clip => clip.sourceKey === offer.sourceKey);
      const frozen = await freezeSource(offer.url, "video", offer.versionId, stem(offer.name));
      if (!existing.length) {
        const clip = makeClip(offer, frozen);
        project.value.clips.push({ ...clip, name: stem(offer.name) || `片段 ${project.value.clips.length + 1}` });
        selectedClipId.value = clip.id;
        noticeMessage.value = "已把源画面冻结为片段；后续上游重跑不会改动它。";
      } else {
        for (const clip of existing) {
          clip.archived.push({
            versionId: clip.versionId,
            capturedAt: clip.capturedAt,
            snapshotPath: clip.snapshotPath,
            sourceUrl: clip.sourceUrl,
          });
          clip.versionId = frozen.digest;
          clip.capturedAt = new Date().toISOString();
          clip.snapshotPath = frozen.snapshotPath;
          clip.mimeType = frozen.mimeType;
          clip.sourceUrl = offer.url;
          clip.duration = frozen.probed.duration;
          clip.width = frozen.probed.width;
          clip.height = frozen.probed.height;
          clip.fps = frozen.probed.fps;
          clip.hasAudio = frozen.probed.hasAudio;
          clip.inPoint = clamp(clip.inPoint, 0, Math.max(0, clip.outPoint - MIN_CLIP_LENGTH));
          clip.outPoint = clamp(clip.outPoint, clip.inPoint + MIN_CLIP_LENGTH, frozen.probed.duration);
          if (!clip.hasAudio) clip.muted = true;
        }
        noticeMessage.value = `已确认新版，${existing.length} 个片段改用新快照；旧版本仍可追溯，不会被删除。`;
      }
    }
    const next = { ...offered.value };
    delete next[offer.sourceKey];
    offered.value = next;
    const index = Math.max(0, project.value.clips.findIndex(clip => clip.id === selectedClipId.value));
    selectedClipId.value = project.value.clips[index]?.id || "";
    await nextTick();
    await renderPreviewAt(project.value.clips.length ? timelineStart(index) : 0, false);
  } catch (cause) {
    errorMessage.value = `导入失败：${messageOf(cause)}`;
  }
}

async function addVideoMaterial(material: Material) {
  if (exporting.value) return;
  const existing = Object.values(offered.value).find(offer => offer.sourceKey === `workspace:${material.path}`);
  if (existing && !isIgnored(existing)) {
    await acceptOffer(existing);
    return;
  }
  pausePlayback();
  try {
    const frozen = await freezeSource(material.path, "video", "", material.name);
    const offer: Offer = { sourceKey: `workspace:${material.path}`, kind: "video", url: material.path, name: material.name, mimeType: frozen.mimeType, versionId: frozen.digest, size: 0, detectedAt: new Date().toISOString() };
    const clip = makeClip(offer, frozen);
    project.value.clips.push(clip);
    selectedClipId.value = clip.id;
    showMaterials.value = false;
    noticeMessage.value = `已冻结并加入「${clip.name}」。`;
    await nextTick();
    await renderPreviewAt(timelineStart(project.value.clips.length - 1), false);
  } catch (cause) {
    errorMessage.value = `加入片段失败：${messageOf(cause)}`;
  }
}

async function setIndependentAudioFromMaterial(material: Material) {
  if (exporting.value) return;
  const existing = Object.values(offered.value).find(offer => offer.sourceKey === `workspace:${material.path}`);
  if (existing && !isIgnored(existing)) {
    await acceptOffer(existing);
    return;
  }
  try {
    const frozen = await freezeSource(material.path, "audio", "", material.name);
    const previous = project.value.independentAudio;
    project.value.independentAudio = {
      id: previous?.id || randomId(),
      label: stem(material.name),
      sourceKey: `workspace:${material.path}`,
      sourceUrl: material.path,
      versionId: frozen.digest,
      capturedAt: new Date().toISOString(),
      snapshotPath: frozen.snapshotPath,
      mimeType: frozen.mimeType,
      duration: frozen.probed.duration,
      archived: previous ? [...previous.archived, { versionId: previous.versionId, capturedAt: previous.capturedAt, snapshotPath: previous.snapshotPath, sourceUrl: previous.sourceUrl }] : [],
    };
    loadedAudioPath = "";
    showMaterials.value = false;
    noticeMessage.value = "已冻结并设为独立音轨；播放或导出时与保留的片段原声混合。";
  } catch (cause) {
    errorMessage.value = `设置音轨失败：${messageOf(cause)}`;
  }
}

function removeIndependentAudio() {
  if (exporting.value) return;
  pausePlayback();
  project.value.independentAudio = null;
  loadedAudioPath = "";
  if (externalAudioEl.value) {
    externalAudioEl.value.pause();
    externalAudioEl.value.removeAttribute("src");
  }
  noticeMessage.value = "已移除独立音轨；原文件与旧快照仍留在工作区。";
}

function timelineStart(index: number) {
  let total = 0;
  for (let cursor = 0; cursor < index; cursor += 1) total += clipLength(project.value.clips[cursor]);
  return total;
}

function locateTimeline(time: number) {
  const value = clamp(time, 0, totalDuration.value);
  let cursor = 0;
  for (let index = 0; index < project.value.clips.length; index += 1) {
    const clip = project.value.clips[index];
    const length = clipLength(clip);
    if (value < cursor + length || index === project.value.clips.length - 1) {
      return { index, offset: clamp(value - cursor, 0, length) };
    }
    cursor += length;
  }
  return { index: 0, offset: 0 };
}

function mediaReady(element: HTMLMediaElement) {
  return new Promise<void>((resolve, reject) => {
    if (element.readyState >= 1) {
      resolve();
      return;
    }
    const cleanup = () => {
      element.removeEventListener("loadedmetadata", onReady);
      element.removeEventListener("error", onError);
      clearTimeout(timer);
    };
    const onReady = () => { cleanup(); resolve(); };
    const onError = () => { cleanup(); reject(new Error("预览媒体无法解码")); };
    const timer = setTimeout(() => { cleanup(); reject(new Error("预览媒体加载超时")); }, 15000);
    element.addEventListener("loadedmetadata", onReady, { once: true });
    element.addEventListener("error", onError, { once: true });
  });
}

async function renderPreviewAt(time: number, resume: boolean) {
  if (!project.value.clips.length) return;
  const token = ++previewToken;
  const position = clamp(time, 0, Math.max(0, totalDuration.value - 0.001));
  let location = locateTimeline(time >= totalDuration.value ? Math.max(0, totalDuration.value - 0.04) : position);
  if (!project.value.clips[location.index]) return;
  const clip = project.value.clips[location.index];
  selectedClipId.value = clip.id;
  playhead.value = time >= totalDuration.value ? totalDuration.value : position;
  previewLoading.value = true;
  try {
    const video = playerEl.value;
    if (!video) return;
    if (loadedClipId.value !== clip.id) {
      const url = await ensureObjectUrl(clip.snapshotPath, clip.mimeType);
      if (token !== previewToken || !playerEl.value) return;
      loadedClipId.value = clip.id;
      loadedClipIndex.value = location.index;
      previewDimensions.value = { width: clip.width, height: clip.height };
      video.src = url;
      video.load();
      await mediaReady(video);
    }
    if (token !== previewToken || !playerEl.value) return;
    loadedClipIndex.value = location.index;
    video.muted = !resume || clip.muted || !clip.hasAudio;
    const localTime = clip.inPoint + clamp(location.offset, 0, Math.max(0, clipLength(clip) - 0.02));
    if (Math.abs(video.currentTime - localTime) > 0.015) video.currentTime = localTime;
    if (resume && playing.value) await video.play();
    else video.pause();
  } catch (cause) {
    if (token === previewToken) noticeMessage.value = `预览暂时不可用：${messageOf(cause)}。已冻结文件仍可用于导出。`;
  } finally {
    if (token === previewToken) previewLoading.value = false;
  }
}

async function prepareExternalAudio(resume: boolean) {
  const element = externalAudioEl.value;
  if (!element) return;
  const audio = project.value.independentAudio;
  if (!audio) {
    element.pause();
    return;
  }
  try {
    if (loadedAudioPath !== audio.snapshotPath) {
      const url = await ensureObjectUrl(audio.snapshotPath, audio.mimeType);
      loadedAudioPath = audio.snapshotPath;
      element.src = url;
      element.load();
      await mediaReady(element);
    }
    element.currentTime = Math.min(playhead.value, Math.max(0, (element.duration || audio.duration) - 0.02));
    element.muted = false;
    if (resume && playing.value) {
      if (playhead.value < (element.duration || audio.duration)) await element.play();
    } else {
      element.pause();
    }
  } catch (cause) {
    noticeMessage.value = `独立音轨预览不可用：${messageOf(cause)}。导出仍会使用冻结文件。`;
  }
}

async function startPlayback() {
  if (!project.value.clips.length || exporting.value) return;
  if (playing.value) return;
  if (playhead.value >= totalDuration.value - 0.02) playhead.value = 0;
  playing.value = true;
  await prepareExternalAudio(true);
  if (!playing.value) return;
  await renderPreviewAt(playhead.value, true);
  if (!playing.value) return;
  cancelAnimationFrame(rafHandle);
  rafHandle = requestAnimationFrame(tickPlayback);
}

function pausePlayback() {
  playing.value = false;
  previewToken += 1;
  cancelAnimationFrame(rafHandle);
  if (playerEl.value) {
    playerEl.value.pause();
    playerEl.value.muted = true;
  }
  if (externalAudioEl.value) externalAudioEl.value.pause();
  previewLoading.value = false;
}

function finishPlayback() {
  playing.value = false;
  cancelAnimationFrame(rafHandle);
  playhead.value = totalDuration.value;
  if (playerEl.value) {
    playerEl.value.pause();
    playerEl.value.muted = true;
  }
  if (externalAudioEl.value) externalAudioEl.value.pause();
}

function tickPlayback() {
  if (!playing.value) return;
  rafHandle = requestAnimationFrame(tickPlayback);
  if (switchingClip) return;
  const video = playerEl.value;
  const clip = project.value.clips[loadedClipIndex.value];
  if (!video || !clip) return;
  const length = clipLength(clip);
  const local = clamp(video.currentTime - clip.inPoint, 0, length);
  playhead.value = Math.min(totalDuration.value, timelineStart(loadedClipIndex.value) + local);
  if (video.currentTime >= clip.outPoint - 0.025 || video.ended) {
    const nextIndex = loadedClipIndex.value + 1;
    if (nextIndex >= project.value.clips.length) {
      finishPlayback();
      return;
    }
    switchingClip = true;
    void renderPreviewAt(timelineStart(nextIndex), true).finally(() => { switchingClip = false; });
    return;
  }
  const audio = externalAudioEl.value;
  const independent = project.value.independentAudio;
  if (audio && independent) {
    const available = audio.duration || independent.duration;
    if (playhead.value >= available - 0.02) {
      if (!audio.paused) audio.pause();
    } else if (Math.abs(audio.currentTime - playhead.value) > 0.12) {
      audio.currentTime = Math.min(playhead.value, Math.max(0, available - 0.02));
    }
  }
}

function togglePlay() {
  if (exporting.value || !project.value.clips.length) return;
  if (playing.value) pausePlayback();
  else void startPlayback();
}

async function restartPreview() {
  if (!project.value.clips.length) return;
  pausePlayback();
  playhead.value = 0;
  selectedClipId.value = project.value.clips[0].id;
  await renderPreviewAt(0, false);
}

function onSeekInput(event: Event) {
  pausePlayback();
  const value = Number((event.target as HTMLInputElement).value) || 0;
  playhead.value = clamp(value, 0, totalDuration.value);
  void renderPreviewAt(playhead.value, false);
}

async function selectClip(index: number) {
  if (exporting.value || dragFrom.value !== null) return;
  pausePlayback();
  const clip = project.value.clips[index];
  if (!clip) return;
  selectedClipId.value = clip.id;
  dragOver.value = null;
  await renderPreviewAt(timelineStart(index), false);
}

function setClipMuted(value: boolean) {
  if (!selectedClip.value || exporting.value) return;
  selectedClip.value.muted = value;
  void renderPreviewAt(playhead.value, false);
}

function moveSelected(direction: number) {
  const from = selectedIndex.value;
  const to = from + direction;
  if (to < 0 || to >= project.value.clips.length || exporting.value) return;
  pausePlayback();
  const next = [...project.value.clips];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  project.value.clips = next;
  selectedClipId.value = moved.id;
  playhead.value = timelineStart(to);
  void renderPreviewAt(playhead.value, false);
}

async function removeSelectedClip() {
  if (!selectedClip.value || exporting.value) return;
  pausePlayback();
  const index = selectedIndex.value;
  project.value.clips.splice(index, 1);
  selectedClipId.value = project.value.clips[Math.min(index, project.value.clips.length - 1)]?.id || "";
  playhead.value = 0;
  if (!project.value.clips.length) {
    previewToken += 1;
    loadedClipId.value = "";
    loadedClipIndex.value = -1;
    previewDimensions.value = { width: 0, height: 0 };
    if (playerEl.value) {
      playerEl.value.removeAttribute("src");
      playerEl.value.load();
    }
    noticeMessage.value = "已从成片移除片段；冻结源文件仍留在工作区。";
    return;
  }
  await nextTick();
  await renderPreviewAt(0, false);
  noticeMessage.value = "已从成片移除片段；冻结源文件仍留在工作区。";
}

function startReorder(index: number, event: DragEvent) {
  if (exporting.value) return;
  pausePlayback();
  dragFrom.value = index;
  dragOver.value = index;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(index));
  }
}

function dropReorder(index: number) {
  if (dragFrom.value === null || exporting.value) return;
  const from = dragFrom.value;
  dragFrom.value = null;
  dragOver.value = null;
  if (from === index) return;
  const next = [...project.value.clips];
  const [moved] = next.splice(from, 1);
  next.splice(index, 0, moved);
  project.value.clips = next;
  selectedClipId.value = moved.id;
  playhead.value = timelineStart(index);
  void renderPreviewAt(playhead.value, false);
}

function endReorder() {
  dragFrom.value = null;
  dragOver.value = null;
}

function setTrim(side: TrimSide, value: number, preview = true) {
  const clip = selectedClip.value;
  if (!clip || exporting.value) return;
  const index = selectedIndex.value;
  if (side === "in") clip.inPoint = roundTime(clamp(value, 0, clip.outPoint - MIN_CLIP_LENGTH));
  else clip.outPoint = roundTime(clamp(value, clip.inPoint + MIN_CLIP_LENGTH, clip.duration));
  if (!preview) return;
  const local = side === "in" ? 0 : Math.max(0, clipLength(clip) - 0.04);
  playhead.value = timelineStart(index) + local;
  void renderPreviewAt(playhead.value, false);
}

function nudgeTrim(side: TrimSide, delta: number) {
  const clip = selectedClip.value;
  if (!clip) return;
  pausePlayback();
  setTrim(side, (side === "in" ? clip.inPoint : clip.outPoint) + delta);
}

function onTrimKey(side: TrimSide, event: KeyboardEvent) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || !selectedClip.value) return;
  event.preventDefault();
  pausePlayback();
  const clip = selectedClip.value;
  if (event.key === "Home") {
    setTrim(side, side === "in" ? 0 : clip.inPoint + MIN_CLIP_LENGTH);
    return;
  }
  if (event.key === "End") {
    setTrim(side, side === "in" ? clip.outPoint - MIN_CLIP_LENGTH : clip.duration);
    return;
  }
  const delta = event.shiftKey ? 0.01 : 0.1;
  if (event.key === "ArrowLeft") setTrim(side, (side === "in" ? clip.inPoint : clip.outPoint) - delta);
  if (event.key === "ArrowRight") setTrim(side, (side === "in" ? clip.inPoint : clip.outPoint) + delta);
}

function startTrimDrag(side: TrimSide, event: PointerEvent) {
  if (playing.value || exporting.value) return;
  pausePlayback();
  trimSide.value = side;
  (event.currentTarget as HTMLElement | null)?.focus();
  window.addEventListener("pointermove", onTrimMove);
  window.addEventListener("pointerup", stopTrimDrag, { once: true });
  window.addEventListener("pointercancel", stopTrimDrag, { once: true });
}

function onTrimMove(event: PointerEvent) {
  const rail = trimRailEl.value;
  const clip = selectedClip.value;
  if (!rail || !clip || !trimSide.value) return;
  event.preventDefault();
  const rect = rail.getBoundingClientRect();
  if (rect.width <= 0) return;
  const time = clamp((event.clientX - rect.left) / rect.width, 0, 1) * clip.duration;
  setTrim(trimSide.value, time);
}

function stopTrimDrag() {
  trimSide.value = null;
  window.removeEventListener("pointermove", onTrimMove);
  window.removeEventListener("pointercancel", stopTrimDrag);
}

function buildFilterGraph(clips: Clip[], independent: IndependentAudio | null, total: number, width: number, height: number, fps: number, audioOffset = 0) {
  const parts: string[] = [];
  clips.forEach((clip, index) => {
    const start = clip.inPoint.toFixed(3);
    const end = clip.outPoint.toFixed(3);
    const duration = clipLength(clip).toFixed(3);
    // Include the frame containing inPoint. A fractional episode cut can otherwise
    // sit between two frame timestamps and omit that frame from both episodes.
    const videoStart = Math.max(0, Math.floor(clip.inPoint * fps + 1e-6) / fps - 1e-4).toFixed(6);
    parts.push(`[${index}:v]trim=start=${videoStart}:end=${end},setpts=PTS-STARTPTS,scale=${width}:${height}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,fps=${fps},format=yuv420p[v${index}]`);
    if (!clip.muted && clip.hasAudio) {
      parts.push(`[${index}:a]atrim=start=${start}:end=${end},asetpts=PTS-STARTPTS,aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${duration},atrim=duration=${duration}[a${index}]`);
    } else {
      parts.push(`anullsrc=r=48000:cl=stereo,atrim=duration=${duration},asetpts=PTS-STARTPTS,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a${index}]`);
    }
  });
  parts.push(`${clips.map((_, index) => `[v${index}][a${index}]`).join("")}concat=n=${clips.length}:v=1:a=1[outv][outa]`);
  let finalAudio = "outa";
  // A later episode starts after a short track has already ended. Feeding that
  // empty slice to amix shortens the episode's otherwise complete original audio.
  if (independent && independent.duration > Math.max(0, audioOffset)) {
    const inputIndex = clips.length;
    const originalAudible = clips.some(clip => !clip.muted && clip.hasAudio);
    const audioBase = `[${inputIndex}:a]atrim=start=${Math.max(0, audioOffset).toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo`;
    if (originalAudible) {
      parts.push(`${audioBase}[extraaudio]`);
      parts.push(`[outa][extraaudio]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,alimiter=limit=0.95:level=false,atrim=duration=${total.toFixed(3)}[finalaudio]`);
    } else {
      parts.push(`${audioBase},apad=whole_dur=${total.toFixed(3)},atrim=duration=${total.toFixed(3)}[finalaudio]`);
    }
    finalAudio = "finalaudio";
  }
  return { graph: parts.join(";\n"), videoLabel: "outv", audioLabel: finalAudio };
}

function timemarkToSeconds(value: string) {
  const match = String(value || "").match(/(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

type ExportKind = "film" | "episode";

async function exportSequence(clips: Clip[], frozenProject: StudioProject, dims: { width: number; height: number; fps: number }, info: { kind: ExportKind; episodeIndex?: number; episodeCount?: number; audioOffset?: number }): Promise<ExportRecord> {
  const ws = files.getWorkspaceFiles();
  const total = clips.reduce((sum, clip) => sum + clipLength(clip), 0);
  const { graph, videoLabel, audioLabel } = buildFilterGraph(clips, frozenProject.independentAudio, total, dims.width, dims.height, dims.fps, info.audioOffset || 0);
  const exportId = randomId();
  const outputPath = info.kind === "episode"
    ? `${studioCache}/episode-${String((info.episodeIndex || 0) + 1).padStart(2, "0")}-${exportId}.mp4`
    : `${studioCache}/film-${exportId}.mp4`;
  let started = false;
  let completed = false;
  try {
    if (!exportController) throw new Error("导出任务已结束");
    const session = await ffmpeg(exportController.signal);
    if (!exporting.value) throw new Error("导出任务已结束");
    const command = session();
    clips.forEach(clip => command.input(clip.snapshotPath));
    if (frozenProject.independentAudio) command.input(frozenProject.independentAudio.snapshotPath);
    command.complexFilter(graph);
    command.output(outputPath);
    command.videoCodec("libx264").audioCodec("aac").audioBitrate("192k");
    command.outputOptions([
      "-map", `[${videoLabel}]`, "-map", `[${audioLabel}]`,
      "-crf", "21", "-preset", "veryfast", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
      "-movflags", "+faststart", "-t", total.toFixed(3),
    ]);
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = (cause?: unknown) => {
        if (settled) return;
        settled = true;
        if (cause) reject(cause instanceof Error ? cause : new Error(String(cause)));
        else resolve();
      };
      command.on("start", (line: string) => { started = true; lastExportCommand = String(line); });
      command.on("progress", (progress: any) => {
        const fromFrames = progress?.percent;
        const parsed = typeof fromFrames === "number" && Number.isFinite(fromFrames) ? fromFrames : (timemarkToSeconds(progress?.timemark) / Math.max(total, 0.01) * 100);
        exportPercent.value = Math.round(clamp(parsed, 0, 100));
      });
      command.on("error", (cause: unknown) => finish(cause));
      command.on("end", () => finish());
      try {
        command.run();
      } catch (cause) {
        finish(cause);
      }
    });
    const verified = await probeMedia(outputPath, "video");
    if (!(verified.duration > 0)) throw new Error("导出完成但结果无法读取");
    const originalAudible = clips.some(clip => !clip.muted && clip.hasAudio);
    const independentAudible = Boolean(frozenProject.independentAudio && frozenProject.independentAudio.duration > Math.max(0, info.audioOffset || 0));
    const audioMode = originalAudible && independentAudible
      ? "保留片段原声 + 独立音轨"
      : originalAudible ? "只保留片段原声" : independentAudible ? "仅保留独立音轨" : "全片静音";
    const record: ExportRecord = {
      id: exportId,
      path: outputPath,
      createdAt: new Date().toISOString(),
      clipCount: clips.length,
      totalDuration: total,
      width: dims.width,
      height: dims.height,
      fps: dims.fps,
      mode: info.kind === "episode" ? `第 ${(info.episodeIndex || 0) + 1} 集 · ${audioMode}` : audioMode,
      kind: info.kind,
      ...(info.kind === "episode" ? { episodeIndex: info.episodeIndex, episodeCount: info.episodeCount } : {}),
    };
    project.value.exports.unshift(record);
    if (info.kind === "film") {
      (outputs.value as Record<string, unknown>).video = { dataType: "VIDEO", value: { url: outputPath, mimeType: "video/mp4" } };
      syncNodeData();
    }
    completed = true;
    return record;
  } finally {
    if (!completed) {
      try { await ws.remove(outputPath); } catch { /* A cancelled encoder may not have created a target yet. */ }
    }
  }
}

async function exportFilm() {
  if (exporting.value || busy.value === "import" || episodeState.value.running || !project.value.clips.length) return;
  pausePlayback();
  exportController = new AbortController();
  exporting.value = true;
  exportError.value = "";
  noticeMessage.value = "";
  exportPercent.value = 0;
  const frozenProject = clone(project.value);
  const clips = frozenProject.clips;
  const total = clips.reduce((sum, clip) => sum + clipLength(clip), 0);
  const dims = exportDimensions.value;
  try {
    const record = await exportSequence(clips, frozenProject, dims, { kind: "film" });
    exportPercent.value = 100;
    noticeMessage.value = `已导出整片「${basename(record.path)}」，${clips.length} 段，${fmtPrecise(total)}。`;
  } catch (cause) {
    if (exportController.signal.aborted) {
      noticeMessage.value = "已取消导出；未完成的文件不会列为成片。";
    } else {
      exportError.value = `导出未完成：${describeExportError(cause)}`;
    }
  } finally {
    exportController = null;
    exporting.value = false;
    exportPercent.value = 0;
  }
}

async function exportEpisodes() {
  if (exporting.value || busy.value === "import" || episodeState.value.running || !project.value.clips.length) return;
  const plans = episodePlans.value;
  if (!plans.length) return;
  pausePlayback();
  exportController = new AbortController();
  exporting.value = true;
  exportError.value = "";
  noticeMessage.value = "";
  exportPercent.value = 0;
  episodeState.value = { running: true, completed: 0, total: plans.length, current: 1, failed: false };
  const frozenProject = clone(project.value);
  const dims = exportDimensions.value;
  try {
    for (let index = 0; index < plans.length; index += 1) {
      episodeState.value.current = index + 1;
      exportPercent.value = 0;
      const slices = plans[index].segments.map(segment => segment.clip);
      await exportSequence(slices, frozenProject, dims, { kind: "episode", episodeIndex: index, episodeCount: plans.length, audioOffset: plans[index].start });
      episodeState.value.completed = index + 1;
    }
    exportPercent.value = 100;
    showExports.value = true;
    noticeMessage.value = `已按每集 ${project.value.episodeSeconds} 秒导出 ${plans.length} 集；各集文件已保留在导出记录。video 端口只更新整片导出。`;
  } catch (cause) {
    episodeState.value.failed = true;
    if (exportController.signal.aborted) {
      noticeMessage.value = `已取消分集导出；已完成 ${episodeState.value.completed}/${plans.length} 集，未完成的文件不会列为成片。`;
    } else {
      exportError.value = `分集导出未完成（第 ${episodeState.value.current}/${plans.length} 集）：${describeExportError(cause)}`;
    }
  } finally {
    exportController = null;
    exporting.value = false;
    episodeState.value.running = false;
    exportPercent.value = 0;
    if (episodeState.value.completed > 0) showExports.value = true;
  }
}

let lastExportCommand = "";

function cancelExport() {
  if (!exportController || !exporting.value) return;
  exportController.abort();
  exportError.value = "";
}

async function initialize() {
  if (initialized) return;
  errorMessage.value = "";
  const ws = files.getWorkspaceFiles();
  let loadedFromCanvas = false;
  let raw: unknown = node.data?.studioProject;
  if (raw && (raw as StudioProject).schemaVersion === 1) {
    loadedFromCanvas = true;
  } else {
    try {
      raw = await ws.readJson(projectFilePath);
      projectFileExists = true;
    } catch {
      raw = null;
    }
  }
  project.value = normalizeProject(raw);
  episodeTargetInput.value = project.value.episodeSeconds;
  selectedClipId.value = project.value.clips[0]?.id || "";
  node.data.studioProject = clone(project.value);
  if (loadedFromCanvas) {
    try { await ws.readJson(projectFilePath); projectFileExists = true; } catch { projectFileExists = false; }
  }
  initialized = true;
  ready.value = true;
  saveState.value = projectFileExists ? "saved" : "idle";
  nodeEvent.on("input:videoInput", (values: any[] | any) => { void inspectIncoming("video", values); });
  nodeEvent.on("input:audioInput", (values: any[] | any) => { void inspectIncoming("audio", values); });
  await nextTick();
  if (project.value.clips.length) await renderPreviewAt(0, false);
}

watch(project, () => {
  if (ready.value) scheduleProjectSave();
}, { deep: true });

nodeEvent.on("save", async () => {
  if (initialized) await flushProject();
});
nodeEvent.on("delete", async () => {
  pausePlayback();
  cancelExport();
  if (initialized) await flushProject();
});

onMounted(() => { void initialize().catch(cause => { errorMessage.value = `无法打开工程：${messageOf(cause)}`; }); });

onBeforeUnmount(() => {
  pausePlayback();
  cancelExport();
  if (aiController) aiController.abort();
  stopTrimDrag();
  if (saveTimer) clearTimeout(saveTimer);
  for (const url of objectUrls.values()) URL.revokeObjectURL(url);
  objectUrls.clear();
});
</script>

<style scoped>
.telaStudioNode { --ink: #0b141b; --panel: #12212b; --panel2: #172a35; --line: rgba(139, 184, 194, 0.18); --text: #eef5f1; --muted: #78929c; --accent: #ffb35a; --teal: #62d7bd; font-family: "Segoe UI", "Microsoft YaHei", sans-serif; color: var(--text); }
.telaStudioNode, .telaStudioNode * { box-sizing: border-box; }
.studioShell { --ink: #0b141b; --panel: #12212b; --panel2: #172a35; --line: rgba(139, 184, 194, 0.18); --text: #eef5f1; --muted: #78929c; --accent: #ffb35a; --teal: #62d7bd; position: relative; height: 696px; display: flex; flex-direction: column; overflow: hidden; border-radius: 13px; background: radial-gradient(120% 150% at 8% 0%, #172831 0%, #0b151c 58%, #091218 100%); border: 1px solid rgba(147, 199, 205, 0.16); box-shadow: inset 0 1px 0 rgba(255,255,255,0.055); font-size: 13px; line-height: 1.45; }
button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; }
button:disabled { opacity: 0.42; cursor: not-allowed; }
.studioHeader { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 14px 24px 10px; border-bottom: 1px solid var(--line); background: linear-gradient(90deg, rgba(255,179,90,0.065), transparent 40%); }
.brandBlock { display: flex; flex-direction: column; gap: 6px; }
.brandMark, .eyebrow { color: var(--accent); font-size: 10px; font-weight: 700; letter-spacing: 0.2em; }
.titleRow { display: flex; align-items: baseline; gap: 12px; }
h1 { margin: 0; font: 700 27px/1.05 Georgia, "Times New Roman", serif; letter-spacing: 0.02em; }
.edition { color: var(--muted); font-size: 11px; letter-spacing: 0.07em; }
.headerStatus { display: flex; align-items: center; gap: 12px; font-size: 12px; color: var(--muted); white-space: nowrap; }
.headerStatus strong { color: var(--text); font-size: 18px; font-family: Consolas, "SFMono-Regular", monospace; font-weight: 500; }
.saveState { display: inline-flex; align-items: center; gap: 6px; }
.saveState i { display: block; width: 6px; height: 6px; border-radius: 50%; background: var(--teal); box-shadow: 0 0 9px rgba(98,215,189,0.65); }
.saveState.saving i { background: var(--accent); animation: pulse 1.1s ease-in-out infinite; }
.saveState.error i { background: #ff6f73; }
.headerDivider { width: 1px; height: 16px; background: var(--line); }
.clipCount { color: #b5cbd0; }
.messageBar { position: absolute; z-index: 40; top: 140px; left: 24px; right: 24px; display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 8px 12px; border: 1px solid rgba(255,179,90,0.3); border-radius: 8px; background: #2a251d; color: #ffdcae; box-shadow: 0 12px 28px rgba(0,0,0,0.48); font-size: 12px; max-height: 96px; overflow: auto; }
.messageBar span { min-width: 0; overflow-wrap: anywhere; line-height: 1.5; }
.messageBar.messageError { border-color: rgba(255,111,115,0.45); background: #352126; color: #ffbabb; }
.messageBar button { flex: 0 0 auto; color: inherit; opacity: 0.65; font-size: 18px; line-height: 1; padding: 0 3px; }
.toolbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 8px 24px; }
.toolGroup, .transport, .updateActions, .materialHeaderActions, .mixerActions, .exportActions, .inspectorMove, .emptyActions { display: flex; align-items: center; gap: 8px; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 12px; border-radius: 7px; border: 1px solid var(--line); background: rgba(136,177,188,0.075); color: #c9dce0; font-size: 12px; font-weight: 600; transition: background 0.16s, border-color 0.16s, transform 0.16s; }
.btn:hover:not(:disabled) { background: rgba(136,177,188,0.16); border-color: rgba(142,204,210,0.34); }
.btn:active:not(:disabled) { transform: translateY(1px); }
.btnAccent { color: #1b1408; background: var(--accent); border-color: #ffc278; box-shadow: 0 4px 16px rgba(255,179,90,0.13); }
.btnAccent:hover:not(:disabled) { background: #ffc473; border-color: #ffd297; }
.btnPlus { font-size: 17px; line-height: 0.8; margin-top: -1px; }
.btnGhost { background: transparent; border-color: transparent; color: var(--muted); padding-inline: 8px; }
.btnSmall { padding: 5px 10px; font-size: 11px; }
.btnTiny { padding: 4px 8px; font-size: 10px; border-radius: 5px; }
.btnDangerGhost { color: #ffa5aa; border-color: rgba(255,111,115,0.25); background: rgba(255,111,115,0.055); }
.btnDangerGhost:hover:not(:disabled) { background: rgba(255,111,115,0.14); border-color: rgba(255,111,115,0.42); }
.countBadge { min-width: 17px; height: 17px; padding: 0 4px; border-radius: 9px; background: var(--accent); color: #201605; display: inline-grid; place-items: center; font-size: 10px; font-weight: 700; }
.playButton { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; color: #12221d; background: var(--teal); font-size: 13px; font-weight: 800; box-shadow: 0 0 0 4px rgba(98,215,189,0.075); transition: transform 0.16s, background 0.16s; }
.playButton:hover:not(:disabled) { background: #86e9d3; transform: scale(1.04); }
.transportTime { min-width: 108px; display: flex; align-items: baseline; gap: 5px; font-family: Consolas, monospace; font-variant-numeric: tabular-nums; }
.transportTime strong { font-size: 17px; font-weight: 500; color: var(--text); }
.transportTime span { font-size: 11px; color: var(--muted); }
.updateStack { position: absolute; z-index: 32; top: 140px; left: 24px; right: 24px; display: flex; flex-direction: column; gap: 7px; max-height: 154px; overflow-y: auto; filter: drop-shadow(0 16px 22px rgba(0,0,0,0.45)); }
.updateCard { display: flex; align-items: center; gap: 11px; padding: 9px 12px; border: 1px solid rgba(255,179,90,0.34); border-radius: 9px; background: linear-gradient(90deg, rgba(255,179,90,0.13), rgba(255,179,90,0.035)), #15242c; }
.updateIcon { width: 29px; height: 29px; flex: none; display: grid; place-items: center; border-radius: 8px; background: rgba(255,179,90,0.16); color: var(--accent); font-size: 17px; }
.updateCopy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.updateCopy strong { font-size: 12px; color: #ffe5c4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.updateCopy span { font-size: 11px; color: #afbec0; }
.updateActions { flex: none; }
.materialPanel { position: absolute; z-index: 20; left: 24px; right: 24px; top: 150px; max-height: 392px; display: flex; flex-direction: column; border-radius: 12px; background: #152630; border: 1px solid rgba(142,204,210,0.32); box-shadow: 0 22px 50px rgba(0,0,0,0.55), 0 0 0 1px rgba(0,0,0,0.3); overflow: hidden; }
.materialHeader { display: flex; justify-content: space-between; align-items: center; padding: 13px 16px 11px; border-bottom: 1px solid var(--line); background: linear-gradient(90deg, rgba(98,215,189,0.09), transparent 55%); }
.materialHeader h3 { margin: 3px 0 0; font-family: Georgia, "SimSun", serif; font-size: 18px; font-weight: 500; }
.scanNote { font-size: 11px; color: var(--muted); }
.iconButton { width: 26px; height: 26px; border-radius: 6px; color: var(--muted); font-size: 22px; font-weight: 300; line-height: 1; }
.iconButton:hover { color: var(--text); background: rgba(255,255,255,0.07); }
.materialScroll { overflow-y: auto; padding: 10px 16px 14px; display: flex; flex-direction: column; gap: 10px; }
.materialGroupTitle { display: block; margin-bottom: 6px; color: #89a7ae; font-size: 10px; letter-spacing: 0.07em; }
.materialGrid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.materialItem { display: flex; align-items: center; gap: 7px; min-width: 0; padding: 6px 8px; border-radius: 6px; background: rgba(8,18,24,0.52); border: 1px solid rgba(139,184,194,0.09); }
.materialType { width: 19px; height: 19px; flex: none; display: grid; place-items: center; border-radius: 5px; color: var(--accent); background: rgba(255,179,90,0.12); font-size: 9px; }
.materialTypeAudio { color: var(--teal); background: rgba(98,215,189,0.12); }
.materialName { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #cadce0; font-size: 11px; }
.materialEmpty { padding: 26px 18px; color: var(--muted); font-size: 12px; text-align: center; }
.loadingPane { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: var(--muted); font-size: 12px; }
.loadingSpinner { display: block; width: 19px; height: 19px; border: 2px solid rgba(98,215,189,0.2); border-top-color: var(--teal); border-radius: 50%; animation: spin 0.8s linear infinite; }
.emptyPane { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 20px 80px 52px; }
.emptyFilm { position: relative; width: 158px; height: 104px; margin-bottom: 22px; transform: rotate(-3deg); filter: drop-shadow(0 13px 18px rgba(0,0,0,0.42)); }
.filmPerf { position: absolute; inset: 0 0 auto 0; height: 19px; background: var(--accent); border-radius: 4px 4px 0 0; opacity: 0.9; }
.filmPerf.bottom { inset: auto 0 0 0; border-radius: 0 0 4px 4px; opacity: 0.65; }
.filmWindow { position: absolute; left: 0; right: 0; top: 18px; bottom: 18px; display: flex; background: #203a47; }
.filmWindow span { flex: 1; display: grid; place-items: center; color: rgba(148,220,218,0.55); font: 15px Georgia, serif; border-right: 1px solid rgba(8,18,24,0.65); }
.filmWindow span:last-child { border: 0; }
.emptyPane h2 { margin: 9px 0 7px; font: 500 25px/1.25 Georgia, "SimSun", serif; }
.emptyPane p { max-width: 490px; margin: 0; color: #9ab1b9; font-size: 12px; line-height: 1.7; }
.emptyActions { margin-top: 18px; }
.emptySteps { display: flex; gap: 24px; margin-top: 28px; color: #6e8a93; font-size: 10px; letter-spacing: 0.03em; }
.emptySteps b { color: var(--accent); font-family: Consolas, monospace; margin-right: 5px; font-size: 10px; }
.incomingHint { margin-top: 15px; color: #d1e7df; font-size: 11px; }
.stage { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 247px; grid-template-rows: minmax(0, 1fr); gap: 19px; padding: 0 24px 12px; }
.viewerColumn { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.viewerFrame { position: relative; flex: 1; min-height: 210px; overflow: hidden; border-radius: 10px; background: #050b10; border: 1px solid rgba(149,202,210,0.2); box-shadow: inset 0 0 0 1px rgba(0,0,0,0.55), 0 10px 26px rgba(0,0,0,0.2); }
.previewVideo { display: block; width: 100%; height: 100%; object-fit: contain; background: #050b10; }
.viewerTopLabel, .viewerBottomLabel { position: absolute; pointer-events: none; font-size: 10px; letter-spacing: 0.04em; color: #bbd0d5; text-shadow: 0 1px 4px #000; }
.viewerTopLabel { left: 12px; top: 10px; display: flex; align-items: center; gap: 5px; }
.viewerBottomLabel { display: flex; justify-content: space-between; bottom: 9px; left: 12px; right: 12px; font-family: Consolas, monospace; color: #8ca3ac; }
.liveDot { width: 5px; height: 5px; border-radius: 50%; background: #829ca4; }
.liveDot.pulsing { background: var(--accent); box-shadow: 0 0 7px rgba(255,179,90,0.7); animation: pulse 1.1s ease-in-out infinite; }
.viewerClipName { margin-left: 8px; padding-left: 8px; border-left: 1px solid rgba(255,255,255,0.26); max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.viewerLoading { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(5,11,16,0.35); }
.viewerPlay { position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%); width: 45px; height: 45px; border-radius: 50%; display: grid; place-items: center; color: #14150f; background: rgba(255,179,90,0.93); font-size: 15px; box-shadow: 0 6px 24px rgba(0,0,0,0.32); transition: transform 0.17s, background 0.17s; }
.viewerPlay:hover { background: #ffd193; transform: translate(-50%,-50%) scale(1.07); }
.scrubberRow { margin-top: 8px; height: 17px; display: flex; align-items: center; }
.seekRange { appearance: none; -webkit-appearance: none; width: 100%; height: 3px; margin: 0; border-radius: 2px; background: linear-gradient(90deg, var(--accent) 0%, var(--accent) var(--seekPercent, 30%), rgba(125,166,174,0.24) var(--seekPercent, 30%)); outline: none; cursor: pointer; }
.seekRange::-webkit-slider-thumb { -webkit-appearance: none; width: 11px; height: 11px; border-radius: 50%; background: var(--accent); border: 2px solid #16232a; box-shadow: 0 0 0 2px rgba(255,179,90,0.26); }
.seekRange:disabled { cursor: not-allowed; }
.viewerFoot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 2px 1px 7px; }
.mono { color: #c6d9dd; font: 11px Consolas, monospace; font-variant-numeric: tabular-nums; }
.mono i { color: #506c74; padding: 0 4px; font-style: normal; }
.viewerHint { color: #637f88; font-size: 9px; letter-spacing: 0.015em; }
.mixerCard { display: flex; align-items: center; gap: 10px; min-height: 51px; padding: 7px 10px; border-radius: 8px; background: rgba(16,37,46,0.88); border: 1px solid rgba(98,215,189,0.15); }
.mixerIcon { flex: none; width: 27px; height: 27px; border-radius: 7px; display: grid; place-items: center; color: var(--teal); background: rgba(98,215,189,0.1); font-size: 16px; }
.mixerCopy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.mixerCopy .eyebrow { color: #579e9b; font-size: 8px; letter-spacing: 0.14em; }
.mixerCopy strong { font-size: 11px; font-weight: 600; color: #d6e9e1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mixerCopy .mutedStrong { color: #748f97; font-weight: 400; }
.mixerCopy small { font-size: 9px; color: #749198; }
.mixerActions { flex: none; }
.inspector { min-width: 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-right: 2px; }
.inspectorKicker { display: flex; align-items: center; gap: 7px; color: #7f9ca5; font-size: 10px; letter-spacing: 0.05em; }
.clipNumber { color: var(--accent); font: 12px Consolas, monospace; }
.clipDurationBadge { margin-left: auto; color: #bdd3d8; font: 10px Consolas, monospace; }
.inspectorTitle { margin: 3px 0 10px; font: 500 18px/1.3 Georgia, "SimSun", serif; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.trimBlock, .optionBlock, .versionCard { margin-bottom: 10px; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--line); background: rgba(16,34,44,0.64); }
.fieldLabel { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 8px; color: #9cb6bc; font-size: 10px; letter-spacing: 0.035em; }
.fieldLabel span { color: #e4b882; font: 10px Consolas, monospace; }
.trimRail { position: relative; height: 24px; margin: 0 5px; cursor: ew-resize; touch-action: none; }
.trimRailBase { position: absolute; left: 0; right: 0; top: 7px; height: 10px; border-radius: 3px; background: repeating-linear-gradient(90deg, rgba(138,176,184,0.24) 0 1px, transparent 1px 5px), #172b34; }
.trimRailActive { position: absolute; top: 7px; height: 10px; border-radius: 3px; background: linear-gradient(90deg, #e39549, #ffc779); box-shadow: 0 0 10px rgba(255,179,90,0.13); }
.trimDim { position: absolute; top: 7px; height: 10px; background: rgba(4,9,12,0.56); pointer-events: none; }
.trimDim.left { left: 0; border-radius: 3px 0 0 3px; }
.trimDim.right { right: 0; border-radius: 0 3px 3px 0; }
.trimHandle { appearance: none; position: absolute; top: 0; width: 8px; height: 24px; border-radius: 3px; background: #ffcb84; border: 1px solid #ffe1b9; box-shadow: 0 2px 7px rgba(0,0,0,0.4); cursor: ew-resize; touch-action: none; }
.trimIn { left: 0; }
.trimOut { right: 0; }
.trimHandle:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
.trimReadout { display: flex; justify-content: space-between; color: #6d8992; font: 9px Consolas, monospace; padding-top: 4px; }
.nudgeRow { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-top: 8px; color: #7f9ba3; font-size: 9px; }
.nudgeBtn { padding: 2px 5px; border: 1px solid rgba(139,184,194,0.18); border-radius: 4px; color: #c4d9db; background: rgba(125,167,176,0.08); font: 9px Consolas, monospace; }
.nudgeBtn:hover:not(:disabled) { background: rgba(125,167,176,0.18); }
.nudgeSplit { margin-left: 4px; }
.segmented { display: flex; padding: 2px; border-radius: 6px; background: #0d1c24; }
.segmented button { flex: 1; padding: 5px 7px; border-radius: 4px; color: #769199; font-size: 10px; font-weight: 600; }
.segmented button.active { color: #17201e; background: var(--teal); }
.segmented button:disabled { opacity: 0.35; }
.fieldHelp { margin: 7px 0 0; color: #6e8991; font-size: 9px; line-height: 1.55; }
.versionCard { background: rgba(15,29,39,0.56); }
.versionHead { display: flex; align-items: center; gap: 6px; font-size: 9px; color: #8aa3aa; }
.lockMark { color: var(--teal); font-size: 10px; }
.versionHead code { margin-left: auto; color: #ccdcd9; font: 9px Consolas, monospace; }
.versionSource { margin: 6px 0 5px; color: #b0c6ca; font: 9px Consolas, monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.versionFoot { display: flex; justify-content: space-between; gap: 5px; color: #607e87; font-size: 8px; }
.archiveNote { color: #cca87e; }
.inspectorMove { display: flex; flex-wrap: wrap; gap: 5px; padding-top: 1px; }
.inspectorMove .btnDangerGhost { margin-left: auto; }
.timelineArea { padding: 0 24px 10px; flex: none; }
.timelineHeader { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 7px; }
.timelineHeader h3 { margin: 2px 0 0; font-size: 12px; color: #dbe9e8; font-weight: 600; letter-spacing: 0.02em; }
.timelineHeader small { color: #6d8992; font-weight: 400; font-size: 9px; margin-left: 10px; }
.timelineTotal { color: #75919a; font-size: 10px; }
.timelineTotal b { color: #e0eded; font: 12px Consolas, monospace; font-weight: 400; }
.ruler { position: relative; height: 14px; margin: 0 2px; border-left: 1px solid rgba(141,184,194,0.24); }
.ruler::before { content: ""; position: absolute; left: 0; right: 0; bottom: 2px; height: 1px; background: repeating-linear-gradient(90deg, rgba(136,178,187,0.28) 0 1px, transparent 1px 20px); }
.ruler span { position: absolute; bottom: 3px; transform: translateX(-50%); padding: 0 3px; background: #0d1921; color: #607e88; font: 8px Consolas, monospace; }
.ruler span:first-child { transform: none; }
.ruler span:last-child { transform: translateX(-100%); }
.sequenceTrack { display: flex; align-items: stretch; gap: 7px; min-height: 70px; padding: 6px; border: 1px solid rgba(139,184,194,0.17); border-radius: 9px; background: rgba(9,21,29,0.56); box-shadow: inset 0 2px 9px rgba(0,0,0,0.2); overflow-x: auto; }
.clipCard { position: relative; flex: 0 0 108px; min-width: 88px; display: flex; flex-direction: column; padding: 7px 10px 8px 12px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.11); background: linear-gradient(135deg, color-mix(in srgb, var(--clipTone) 26%, #182932) 0%, #14242e 58%, #10202a 100%); box-shadow: inset 3px 0 0 var(--clipTone), 0 2px 8px rgba(0,0,0,0.15); cursor: grab; user-select: none; transition: transform 0.16s, border-color 0.16s, box-shadow 0.16s, opacity 0.16s; }
.clipCard:hover { border-color: color-mix(in srgb, var(--clipTone) 55%, #c7d5d3); transform: translateY(-1px); }
.clipCard.selected { border-color: var(--clipTone); box-shadow: inset 3px 0 0 var(--clipTone), 0 0 0 1px color-mix(in srgb, var(--clipTone) 35%, transparent), 0 5px 16px rgba(0,0,0,0.27); }
.clipCard.muted { filter: saturate(0.62); }
.clipCard.dragSource { opacity: 0.34; }
.clipCard.dropTarget { border-color: var(--accent); transform: translateY(-2px); }
.clipCardTop { display: flex; justify-content: space-between; align-items: center; color: var(--clipTone); font: 9px Consolas, monospace; }
.clipOrdinal { font-weight: 700; letter-spacing: 0.04em; }
.clipLen { color: #a9c0c5; }
.clipCardName { flex: 1; margin: 5px 0 6px; color: #e4f0ee; font-size: 10px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.clipCardFoot { display: flex; justify-content: space-between; align-items: center; color: #78939c; font-size: 8px; }
.clipVersion { font-family: Consolas, monospace; color: #92afb6; }
.clipAudioTag { color: #b8d7d1; }
.clipCardGrip { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); color: rgba(255,255,255,0.18); font-size: 12px; writing-mode: vertical-rl; letter-spacing: -2px; }
.addClipTile { flex: 0 0 65px; min-width: 59px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 1px dashed rgba(139,184,194,0.29); border-radius: 7px; color: #75919a; background: rgba(132,177,188,0.035); transition: background 0.16s, border-color 0.16s, color 0.16s; }
.addClipTile span { font-size: 20px; font-weight: 300; line-height: 1; }
.addClipTile small { font-size: 9px; }
.addClipTile:hover:not(:disabled) { color: var(--accent); border-color: rgba(255,179,90,0.55); background: rgba(255,179,90,0.06); }
.timelineFoot { display: flex; justify-content: space-between; gap: 12px; margin-top: 5px; color: #5e7c85; font-size: 8px; }
.exportDock { flex: none; display: flex; align-items: center; gap: 18px; padding: 12px 24px 13px; border-top: 1px solid var(--line); background: linear-gradient(90deg, rgba(98,215,189,0.045), rgba(13,28,37,0.65)); }
.exportCopy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.exportCopy .eyebrow { color: var(--teal); font-size: 8px; }
.exportCopy strong { font-size: 12px; color: #e8f2ef; font-weight: 600; }
.exportCopy small { color: #78949c; font-size: 9px; }
.exportButton { position: relative; overflow: hidden; flex: none; min-width: 156px; height: 36px; display: inline-flex; justify-content: center; align-items: center; gap: 10px; padding: 0 14px; border-radius: 7px; background: var(--accent); color: #1d160a; font-size: 11px; font-weight: 800; letter-spacing: 0.02em; box-shadow: 0 6px 18px rgba(255,179,90,0.16); }
.exportButton:hover:not(:disabled) { background: #ffc575; }
.exportButton b { font-size: 17px; font-weight: 400; }
.exportProgressTrack { position: absolute; inset: auto 0 0 0; height: 3px; background: rgba(48,26,8,0.16); }
.exportProgressTrack i { display: block; height: 100%; background: #4d3214; transition: width 0.2s linear; }
.btnOn { color: #e4fff8; background: rgba(98,215,189,0.15); border-color: rgba(98,215,189,0.5); box-shadow: inset 0 0 0 1px rgba(98,215,189,0.08); }
.btnAi { border-color: rgba(255,179,90,0.3); color: #ffdbad; background: rgba(255,179,90,0.055); }
.aiSpark { color: var(--accent); font-size: 13px; text-shadow: 0 0 12px rgba(255,179,90,0.4); }
.tabGlyph { font-size: 12px; opacity: 0.9; }
.sourceTop { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 12px; border-bottom: 1px solid var(--line); background: #10212b; }
.sourceTabs { display: flex; align-items: center; gap: 6px; }
.sourceTabs button { display: inline-flex; align-items: center; gap: 6px; height: 31px; padding: 0 11px; border: 1px solid transparent; border-radius: 7px; color: #84a3aa; font-size: 11px; font-weight: 600; }
.sourceTabs button:hover { color: #d6efea; background: rgba(136,177,188,0.08); }
.sourceTabs button.active { color: #ffe9c9; border-color: rgba(255,179,90,0.28); background: rgba(255,179,90,0.1); }
.sourceTabs button em { min-width: 18px; display: inline-grid; place-items: center; height: 17px; padding: 0 4px; border-radius: 9px; background: rgba(139,184,194,0.13); color: #b8d0d0; font: 10px Consolas, monospace; font-style: normal; }
.sourceTabs button.active em { background: rgba(255,179,90,0.19); color: #ffd5a0; }
.canvasTopline { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 9px 14px 8px; border-bottom: 1px solid rgba(139,184,194,0.09); background: linear-gradient(90deg, rgba(98,215,189,0.055), transparent 67%); }
.canvasIntro { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.canvasIntro .eyebrow { font-size: 8px; color: #53b8a2; letter-spacing: 0.16em; }
.canvasIntro small { color: #85a2a8; font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.canvasTools { flex: none; display: flex; align-items: center; gap: 5px; }
.canvasBody { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.canvasPreview { display: flex; align-items: center; gap: 10px; padding: 8px 14px; border-bottom: 1px solid rgba(139,184,194,0.11); background: rgba(8,18,24,0.38); }
.canvasPreviewScreen { display: grid; place-items: center; width: 96px; height: 54px; flex: none; overflow: hidden; border-radius: 6px; border: 1px solid rgba(139,184,194,0.2); background: #050b10; }
.canvasPreviewScreen video { width: 100%; height: 100%; display: block; object-fit: contain; }
.canvasAudioGlyph { color: var(--teal); font-size: 23px; }
.canvasPreviewCopy { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
.canvasPreviewCopy .eyebrow { color: #85a3aa; font-size: 8px; letter-spacing: 0.13em; }
.canvasPreviewCopy strong { color: #e2f2ee; font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.canvasPreviewCopy small { color: #7f9ca3; font-size: 9px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.canvasPreview audio { flex: none; width: 155px; height: 27px; }
.canvasColumns { display: grid; grid-template-columns: minmax(0,1fr); gap: 9px; flex: 1; min-height: 0; padding: 8px 14px 11px; }
.canvasColumns.hasAudio { grid-template-columns: minmax(0,1.5fr) minmax(0,1fr); }
.canvasColumn { display: flex; flex-direction: column; min-width: 0; min-height: 0; border-radius: 8px; border: 1px solid rgba(139,184,194,0.12); background: rgba(8,18,24,0.31); overflow: hidden; }
.canvasColumn header { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex: none; padding: 6px 9px; border-bottom: 1px solid rgba(139,184,194,0.1); color: #a9c5ca; font-size: 10px; letter-spacing: 0.035em; }
.canvasColumn header b { color: var(--accent); font-size: 9px; }
.canvasColumn header em { font: 9px Consolas, monospace; color: #91afb3; font-style: normal; }
.canvasColumnAudio header b { color: var(--teal); }
.canvasColumnAudio header { color: #9fc9c0; }
.canvasScroll { overflow-y: auto; min-height: 0; padding: 5px; display: flex; flex-direction: column; gap: 4px; max-height: 194px; overscroll-behavior: contain; }
.canvasColumnEmpty { padding: 22px 8px; color: #6f8c93; font-size: 10px; text-align: center; }
.canvasCandidate { display: flex; align-items: center; gap: 5px; min-width: 0; padding: 5px 6px; border: 1px solid transparent; border-radius: 6px; background: rgba(19,39,50,0.56); }
.canvasCandidate.checked { border-color: rgba(255,179,90,0.28); background: rgba(255,179,90,0.065); }
.canvasCandidate.existing { opacity: 0.62; }
.canvasCandidate.previewing { box-shadow: inset 2px 0 0 var(--teal); }
.canvasCandidate label { display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0; cursor: pointer; }
.canvasCandidate input[type="checkbox"] { flex: none; width: 12px; height: 12px; accent-color: var(--accent); margin: 0; cursor: pointer; }
.canvasGlyph { flex: none; width: 22px; height: 22px; display: grid; place-items: center; border-radius: 5px; color: var(--accent); background: rgba(255,179,90,0.11); font-size: 8px; }
.canvasGlyph.audio { color: var(--teal); background: rgba(98,215,189,0.12); font-size: 11px; }
.canvasCopy { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.canvasCopy strong { color: #d6e9e5; font-size: 10px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.canvasCopy small { color: #728f97; font-size: 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.canvasPeek { flex: none; padding: 3px 6px; border-radius: 4px; color: #9cbfbc; background: rgba(136,177,188,0.08); font-size: 9px; }
.canvasPeek:hover:not(:disabled) { color: #e0fff5; background: rgba(98,215,189,0.16); }
.canvasUsed { flex: none; padding: 2px 5px; border: 1px solid rgba(98,215,189,0.2); border-radius: 4px; color: #86bcb1; font-size: 8px; white-space: nowrap; }
.aiPanel { position: absolute; z-index: 24; left: 24px; right: 24px; top: 150px; bottom: 98px; display: flex; flex-direction: column; border-radius: 12px; background: #12232d; border: 1px solid rgba(255,179,90,0.3); box-shadow: 0 22px 54px rgba(0,0,0,0.58), 0 0 0 1px rgba(0,0,0,0.3); overflow: hidden; }
.aiHeader { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex: none; padding: 9px 13px; border-bottom: 1px solid var(--line); background: linear-gradient(90deg, rgba(255,179,90,0.1), rgba(98,215,189,0.035) 62%, transparent); }
.aiTitle { display: flex; align-items: center; gap: 9px; min-width: 0; }
.aiMark { display: grid; place-items: center; width: 29px; height: 29px; flex: none; border-radius: 8px; background: linear-gradient(135deg, rgba(255,179,90,0.25), rgba(98,215,189,0.08)); border: 1px solid rgba(255,179,90,0.29); color: var(--accent); font-size: 16px; }
.aiTitle .eyebrow { display: block; font-size: 8px; color: #c99663; letter-spacing: 0.16em; }
.aiTitle h3 { margin: 1px 0 0; color: #eef8f3; font: 500 17px/1.1 Georgia, "SimSun", serif; }
.aiScope { margin-left: 4px; padding: 3px 7px; border-radius: 10px; border: 1px solid rgba(98,215,189,0.22); color: #97c8bc; background: rgba(98,215,189,0.05); font-size: 9px; white-space: nowrap; }
.aiHeaderTools { display: flex; align-items: center; gap: 5px; min-width: 0; }
.aiModelSelect { display: flex; align-items: center; gap: 6px; min-width: 0; }
.aiModelSelect span { color: #88a2a9; font-size: 9px; white-space: nowrap; }
.aiModelSelect select { max-width: 215px; height: 27px; padding: 0 6px; border: 1px solid rgba(139,184,194,0.24); border-radius: 5px; outline: none; background: #0b1922; color: #d5e9e3; font-size: 10px; }
.aiModelSelect select:focus { border-color: rgba(255,179,90,0.5); }
.aiBody { display: grid; grid-template-columns: minmax(0,1fr) 258px; flex: 1; min-height: 0; }
.aiConversation { display: flex; flex-direction: column; min-width: 0; min-height: 0; border-right: 1px solid var(--line); }
.aiChat { display: flex; flex-direction: column; gap: 8px; flex: 1; min-height: 0; overflow-y: auto; padding: 10px 13px; overscroll-behavior: contain; }
.aiTurn { display: flex; align-items: flex-start; gap: 7px; min-width: 0; }
.aiTurn.role-user { flex-direction: row-reverse; }
.aiRole { flex: none; width: 26px; padding: 2px 0; border-radius: 5px; text-align: center; color: #e5b885; background: rgba(255,179,90,0.11); font-size: 9px; font-weight: 700; }
.role-user .aiRole { color: #102a26; background: rgba(98,215,189,0.8); }
.role-note .aiRole { color: #a8c7c3; background: rgba(139,184,194,0.15); }
.aiBubble { max-width: calc(100% - 38px); padding: 6px 9px; border-radius: 4px 9px 9px 9px; border: 1px solid rgba(139,184,194,0.12); background: rgba(8,18,24,0.55); color: #c6dadd; font-size: 11px; line-height: 1.56; }
.role-user .aiBubble { border-radius: 9px 4px 9px 9px; border-color: rgba(98,215,189,0.19); background: rgba(98,215,189,0.08); color: #def1eb; }
.role-note .aiBubble { border-color: rgba(98,215,189,0.2); background: rgba(98,215,189,0.055); color: #b5d7ce; font-size: 10px; }
.aiBubble p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.aiBubble .aiNotice { display: flex; align-items: center; gap: 6px; color: #8faeb2; font-size: 10px; }
.aiPulse { display: inline-block; width: 5px; height: 5px; flex: none; border-radius: 50%; background: var(--teal); animation: pulse 1.1s ease-in-out infinite; }
.aiComposer { flex: none; padding: 8px 11px 9px; border-top: 1px solid var(--line); background: rgba(8,18,24,0.38); }
.aiComposer textarea { display: block; width: 100%; min-height: 45px; max-height: 96px; resize: vertical; padding: 6px 8px; outline: none; border: 1px solid rgba(139,184,194,0.22); border-radius: 7px; background: #0a1922; color: #e4f1ed; font: 11px/1.5 "Segoe UI", "Microsoft YaHei", sans-serif; }
.aiComposer textarea:focus { border-color: rgba(255,179,90,0.55); box-shadow: 0 0 0 2px rgba(255,179,90,0.08); }
.aiComposer textarea::placeholder { color: #66828b; }
.aiComposerFoot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 5px; }
.aiComposerFoot > span { min-width: 0; color: #7f9ca3; font-size: 9px; line-height: 1.35; }
.aiComposerFoot > div { display: flex; align-items: center; gap: 5px; flex: none; }
.aiActionPane { display: flex; flex-direction: column; gap: 9px; min-width: 0; overflow-y: auto; padding: 10px 11px; background: rgba(8,18,24,0.23); overscroll-behavior: contain; }
.aiGuide ol { display: flex; flex-direction: column; gap: 6px; margin: 7px 0 0; padding: 0; list-style: none; }
.aiGuide li { display: flex; flex-direction: column; gap: 1px; padding-left: 8px; border-left: 2px solid rgba(98,215,189,0.27); }
.aiGuide li b { color: #d1ebe4; font-size: 10px; }
.aiGuide li span { color: #7f9ca3; font-size: 9px; line-height: 1.4; }
.aiProposal, .aiUndo { padding: 8px 9px; border-radius: 8px; border: 1px solid rgba(255,179,90,0.27); background: rgba(255,179,90,0.05); }
.aiProposalHead strong { display: block; margin-top: 3px; color: #ffdfb7; font-size: 12px; line-height: 1.4; }
.aiProposalHead p { margin: 5px 0 0; color: #bfcece; font-size: 10px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.aiProposal dl { display: flex; flex-direction: column; gap: 4px; margin: 8px 0 0; }
.aiProposal dl div { display: flex; gap: 6px; min-width: 0; font-size: 10px; line-height: 1.4; }
.aiProposal dt { flex: none; width: 47px; color: #8ba8ae; }
.aiProposal dd { margin: 0; min-width: 0; color: #d3e4df; overflow-wrap: anywhere; }
.aiProposal small { display: block; margin-top: 6px; color: #8aa5ab; font-size: 9px; line-height: 1.45; }
.aiProposalActions { display: flex; gap: 6px; margin-top: 8px; }
.aiProposalIdle { border-style: dashed; border-color: rgba(139,184,194,0.23); background: rgba(139,184,194,0.025); }
.aiProposalIdle p { margin: 5px 0 0; color: #91acb2; font-size: 10px; line-height: 1.55; }
.aiWarning { margin: 6px 0 0 !important; padding: 5px 7px; border-radius: 5px; border: 1px solid rgba(255,111,115,0.27); background: rgba(255,111,115,0.09); color: #ffc1c3 !important; font-size: 10px; line-height: 1.45 !important; white-space: normal !important; }
.aiUndo { border-color: rgba(98,215,189,0.22); background: rgba(98,215,189,0.035); }
.aiUndo p { margin: 4px 0; color: #c8e4dd; font-size: 10px; line-height: 1.4; }
.aiUndo small { display: block; margin-top: 5px; color: #8aa5ab; font-size: 9px; line-height: 1.45; }
.exportsPanel { position: absolute; z-index: 21; left: 24px; right: 24px; top: 150px; max-height: 365px; display: flex; flex-direction: column; border-radius: 12px; background: #142630; border: 1px solid rgba(98,215,189,0.3); box-shadow: 0 22px 50px rgba(0,0,0,0.55), 0 0 0 1px rgba(0,0,0,0.3); overflow: hidden; }
.exportsHeader { display: flex; justify-content: space-between; align-items: center; flex: none; gap: 12px; padding: 10px 14px 9px; border-bottom: 1px solid var(--line); background: linear-gradient(90deg, rgba(98,215,189,0.09), transparent 55%); }
.exportsHeader h3 { margin: 2px 0 0; font: 500 18px Georgia, "SimSun", serif; }
.exportsHeadMeta { display: flex; align-items: center; gap: 9px; color: #88a6aa; font-size: 10px; }
.exportsList { display: flex; flex-direction: column; gap: 6px; overflow-y: auto; padding: 9px 14px 12px; overscroll-behavior: contain; }
.exportRecord { display: grid; grid-template-columns: 27px minmax(0,1fr) auto; align-items: center; gap: 8px; padding: 7px 9px; border: 1px solid rgba(139,184,194,0.13); border-radius: 7px; background: rgba(8,18,24,0.35); }
.exportOrdinal { color: #56747c; font: 10px Consolas, monospace; }
.exportRecordMain { min-width: 0; }
.exportRecordTitle { display: flex; align-items: center; gap: 7px; min-width: 0; }
.exportKind { flex: none; padding: 2px 5px; border: 1px solid rgba(255,179,90,0.26); border-radius: 4px; color: #f3c284; background: rgba(255,179,90,0.1); font-size: 8px; font-weight: 700; }
.exportKind.episode { border-color: rgba(98,215,189,0.25); color: #8fd9c8; background: rgba(98,215,189,0.08); }
.exportRecordTitle strong { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #d8eae5; font-size: 11px; font-weight: 600; }
.exportRecordMain small { display: block; margin: 2px 0; color: #84a1a7; font-size: 9px; }
.exportRecordPath { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #638189; font: 9px Consolas, monospace; }
.exportRecordMode { max-width: 108px; color: #9ebdb9; font-size: 9px; line-height: 1.4; text-align: right; }
.materialEmpty strong, .materialEmpty span { display: block; }
.materialEmpty strong { margin-bottom: 5px; color: #b9d2d4; font-size: 12px; font-weight: 600; }
.materialEmpty span { line-height: 1.55; }
.exportDock { flex-wrap: wrap; gap: 8px 12px; padding: 10px 24px 11px; }
.exportCopy { flex: 1 1 175px; }
.exportButton { min-width: 108px; height: 34px; padding: 0 12px; font-size: 10px; }
.exportEpisodes { color: #0b201d; background: linear-gradient(135deg, #77e2c8, #5cbbb7); box-shadow: 0 6px 18px rgba(98,215,189,0.13); }
.exportEpisodes:hover:not(:disabled) { background: linear-gradient(135deg, #9af0da, #71d2cf); }
.exportHistoryButton { flex: none; height: 34px; padding: 0 9px; font-size: 10px; }
.exportDock .btnDangerGhost { height: 30px; padding: 0 8px; font-size: 10px; }
.episodeSetting { display: flex; align-items: center; gap: 6px; flex: none; color: #a6c3c9; font-size: 10px; white-space: nowrap; }
.episodeInputWrap { display: inline-flex; align-items: center; height: 29px; padding: 0 6px; border: 1px solid rgba(139,184,194,0.25); border-radius: 6px; background: #0b1922; }
.episodeInputWrap input { width: 51px; outline: none; border: 0; background: transparent; color: #ffe1b4; font: 11px Consolas, monospace; text-align: right; }
.episodeInputWrap i { margin-left: 3px; color: #87a3a8; font-size: 9px; font-style: normal; }
.episodeSetting small { max-width: 170px; overflow: hidden; text-overflow: ellipsis; color: #86a5a8; font-size: 9px; }
.exportStatus { flex-basis: 100%; color: #8fcabb; font-size: 9px; line-height: 1.4; }
.exportError { position: static; flex-basis: 100%; padding: 6px 10px; border-radius: 6px; background: #54252b; border: 1px solid #a64d55; color: #ffd2d3; font-size: 10px; box-shadow: none; }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes pulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
</style>
