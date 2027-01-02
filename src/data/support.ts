/**
 * 直接赞助渠道。向数组追加条目后，/support/ 与 /en/support/ 会自动渲染对应卡片。
 * 二维码图片放在 public/ 下，并把 image 设为站内路径（如 /assets/support-wechat.png）。
 */
export interface DirectSupportChannel {
  id: string;
  name: { zh: string; en: string };
  description: { zh: string; en: string };
  /** 外部赞助平台链接；与 image 至少填写一个。 */
  url?: string;
  /** 赞赏二维码图片路径。 */
  image?: string;
  /** 二维码图片的替代文本，缺省时按渠道名生成。 */
  imageAlt?: { zh: string; en: string };
  /** 外部链接按钮文案，缺省时使用「打开链接」。 */
  action?: { zh: string; en: string };
}

export const directSupportChannels: DirectSupportChannel[] = [
  {
    id: 'wechat',
    name: { zh: '微信赞赏', en: 'WeChat tip' },
    description: { zh: '金额随意，感谢支持。', en: 'Any amount is appreciated.' },
    image: '/assets/support-wechat.webp',
    imageAlt: { zh: '白的微信赞赏码', en: 'Bai’s WeChat tip code' },
    action: { zh: '微信扫码', en: 'Scan with WeChat' },
  },
];
