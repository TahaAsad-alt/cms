'use client'
import { EDIT_PARAM } from '@cms/protocol'
import React, { useEffect, useRef, useState } from 'react'
import { useApp } from '../AppProvider'
import type { Site } from '../api'
import { Icon } from '../ui'
import type { PageEditor } from './usePageEditor'

const DEVICES = { phone: 390, tablet: 834, desktop: 1440 } as const
type Device = keyof typeof DEVICES

/**
 * The real website in edit mode. Stays mounted (hidden) on the other tabs so the page's editable
 * items are always known and every change shows up instantly.
 */
export function Preview({ ed, site, path, visible }: { ed: PageEditor; site: Site; path: string; visible: boolean }) {
  const { t } = useApp()
  const stageRef = useRef<HTMLDivElement>(null)
  const [stage, setStage] = useState({ w: 390, h: 700 })
  const [device, setDevice] = useState<Device>('phone')

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setStage({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // on a phone the page simply fills the screen; wider screens can show other device sizes
  const frameW = stage.w < 600 ? stage.w : DEVICES[device]
  const scale = Math.min(1, (stage.w - (stage.w < 600 ? 0 : 32)) / frameW)
  const frameH = stage.h / scale
  const src = `${site.previewUrl.replace(/\/$/, '')}${path}${path.includes('?') ? '&' : '?'}${EDIT_PARAM}=1`
  const inline = ed.selection?.fromFrame && (ed.selection.valueType === 'text' || ed.selection.valueType === 'richText')

  return (
    <div className={`preview${visible ? '' : ' preview--hidden'}`} aria-hidden={!visible}>
      {visible && stage.w >= 600 && (
        <div className="preview-devices" role="group" aria-label="Device">
          {(Object.keys(DEVICES) as Device[]).map((d) => (
            <button key={d} className={d === device ? 'on' : ''} onClick={() => setDevice(d)} aria-label={t(`ed.${d}`)} title={t(`ed.${d}`)}>
              <Icon name={d === 'phone' ? 'mobile' : d} size={17} />
            </button>
          ))}
        </div>
      )}
      <div className="preview-stage" ref={stageRef}>
        <div className="preview-frame-wrap" style={{ width: frameW * scale, height: frameH * scale }}>
          <iframe
            key={`${ed.frameKey}-${String(site.id)}-${path}`}
            ref={ed.iframeRef}
            src={src}
            title={t('ed.preview')}
            className="preview-frame"
            style={{ width: frameW, height: frameH, transform: `scale(${scale})` }}
          />
        </div>
      </div>
      {visible && !ed.selection && <div className="preview-hint">{t('ed.tapHint')}</div>}
      {visible && inline && (
        <div className="inline-bar" role="status">
          <span>
            <Icon name="edit" size={15} /> {t('ed.inlineEditing')}
          </span>
          <button
            className="btn btn--small"
            onClick={() => {
              const sel = ed.selection!
              ed.post({ source: 'cms-editor', type: 'deselect' })
              setTimeout(() => ed.setSelection({ ...sel, fromFrame: false }), 60)
            }}
          >
            {t('ed.inlineBigger')}
          </button>
          <button className="btn btn--small btn--primary" onClick={() => (ed.post({ source: 'cms-editor', type: 'deselect' }), ed.setSelection(null))}>
            {t('ed.inlineDone')}
          </button>
        </div>
      )}
    </div>
  )
}
