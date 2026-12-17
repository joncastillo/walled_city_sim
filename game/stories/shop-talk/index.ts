import type { Scene } from '../../dialogue'

// Fictional small talk. Nobody here is based on a real resident.
export const shopTalk: Scene[] = [
  {
    with: 'keeper', name: 'Uncle Keung',
    lines: [
      { by: 'keeper', words: '\u963f\u7f8e\uff0c\u653e\u5b78\u5566\uff1f', meaning: 'Ah Mei, is school out already?' },
      { by: 'mei', words: '\u4fc2\u5440\uff0c\u5f37\u53d4\u3002\u5abd\u54aa\u53eb\u6211\u8cb7\u8c49\u6cb9\u3002', meaning: 'Yes, Uncle Keung. Mum sent me for soy sauce.' },
      { by: 'keeper', words: '\u55ba\u6700\u9ad8\u55f0\u683c\uff0c\u7d05\u8272\u84cb\u55f0\u652f\u3002', meaning: 'Top shelf, the one with the red cap.' },
      { by: 'mei', words: '\u592a\u9ad8\u5566\uff0c\u6211\u651e\u5514\u5230\u5440\uff01', meaning: 'It is too high. I can not reach it!' },
      { by: 'keeper', words: '\u7b49\u9663\u5566\uff0c\u6211\u8a08\u5b8c\u6578\u5c31\u5e6b\u4f60\u3002', meaning: 'Wait a moment. I will help when I finish these sums.' },
    ],
  },
  {
    with: 'barber', name: 'the barber',
    lines: [
      { by: 'barber', words: '\u7d30\u8def\u5973\uff0c\u53c8\u569f\u907f\u96e8\u5440\uff1f', meaning: 'Hiding from the rain again, little one?' },
      { by: 'mei', words: '\u5916\u9762\u5572\u6c34\u6ef4\u5230\u6211\u6210\u982d\u90fd\u4fc2\u3002', meaning: 'The pipes outside dripped all over my head.' },
      { by: 'barber', words: '\u5750\u4f4e\u5566\uff0c\u5514\u597d\u6382\u5572\u9aee\u6372\u5440\u3002', meaning: 'Sit down then, and leave the curlers alone.' },
    ],
  },
]
