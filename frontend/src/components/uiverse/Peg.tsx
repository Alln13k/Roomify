/* From Uiverse.io by andrew-manzyk - https://uiverse.io/andrew-manzyk/fast-vampirebat-53
MIT License, Copyright (c) andrew-manzyk (Andrew Manzyk) */
import "./Peg.css";
import { useId } from "react";
export function Peg() {
  const uid = useId().replace(/:/g, "");
  return (
    <div aria-hidden className="rmx-Peg">
      <div className="loader">
        <svg
          id={uid + "-1pegtopone"}
          data-key="pegtopone"
          xmlns="http://www.w3.org/2000/svg"
          xmlnsXlink="http://www.w3.org/1999/xlink"
          viewBox="0 0 100 100"
        >
          <defs>
            <filter id={uid + "-1shine"} data-key="shine">
              <feGaussianBlur stdDeviation="3"></feGaussianBlur>
            </filter>
            <mask id={uid + "-1mask"} data-key="mask">
              <path
                d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
                fill="white"
              ></path>
            </mask>
            <radialGradient
              id={uid + "-1gradient-1"}
              data-key="gradient-1"
              cx="50"
              cy="66"
              fx="50"
              fy="66"
              r="30"
              gradientTransform="translate(0 35) scale(1 0.5)"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="black" stopOpacity="0.3"></stop>
              <stop offset="50%" stopColor="black" stopOpacity="0.1"></stop>
              <stop offset="100%" stopColor="black" stopOpacity="0"></stop>
            </radialGradient>
            <radialGradient
              id={uid + "-1gradient-2"}
              data-key="gradient-2"
              cx="55"
              cy="20"
              fx="55"
              fy="20"
              r="30"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="white" stopOpacity="0.3"></stop>
              <stop offset="50%" stopColor="white" stopOpacity="0.1"></stop>
              <stop offset="100%" stopColor="white" stopOpacity="0"></stop>
            </radialGradient>
            <radialGradient
              id={uid + "-1gradient-3"}
              data-key="gradient-3"
              cx="85"
              cy="50"
              fx="85"
              fy="50"
              xlinkHref={"#" + uid + "-1gradient-2"}
            ></radialGradient>
            <radialGradient
              id={uid + "-1gradient-4"}
              data-key="gradient-4"
              cx="50"
              cy="58"
              fx="50"
              fy="58"
              r="60"
              gradientTransform="translate(0 47) scale(1 0.2)"
              xlinkHref={"#" + uid + "-1gradient-3"}
            ></radialGradient>
            <linearGradient
              id={uid + "-1gradient-5"}
              data-key="gradient-5"
              x1="50"
              y1="90"
              x2="50"
              y2="10"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="black" stopOpacity="0.2"></stop>
              <stop offset="40%" stopColor="black" stopOpacity="0"></stop>
            </linearGradient>
          </defs>
          <g>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill="currentColor"
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-1gradient-1)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill="none"
              stroke="white"
              opacity="0.3"
              strokeWidth="3"
              filter={"url(#" + uid + "-1shine)"}
              mask={"url(#" + uid + "-1mask)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-1gradient-2)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-1gradient-3)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-1gradient-4)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-1gradient-5)"}
            ></path>
          </g>
        </svg>
        <svg
          id={uid + "-2pegtoptwo"}
          data-key="pegtoptwo"
          xmlns="http://www.w3.org/2000/svg"
          xmlnsXlink="http://www.w3.org/1999/xlink"
          viewBox="0 0 100 100"
        >
          <defs>
            <filter id={uid + "-2shine"} data-key="shine">
              <feGaussianBlur stdDeviation="3"></feGaussianBlur>
            </filter>
            <mask id={uid + "-2mask"} data-key="mask">
              <path
                d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
                fill="white"
              ></path>
            </mask>
            <radialGradient
              id={uid + "-2gradient-1"}
              data-key="gradient-1"
              cx="50"
              cy="66"
              fx="50"
              fy="66"
              r="30"
              gradientTransform="translate(0 35) scale(1 0.5)"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="black" stopOpacity="0.3"></stop>
              <stop offset="50%" stopColor="black" stopOpacity="0.1"></stop>
              <stop offset="100%" stopColor="black" stopOpacity="0"></stop>
            </radialGradient>
            <radialGradient
              id={uid + "-2gradient-2"}
              data-key="gradient-2"
              cx="55"
              cy="20"
              fx="55"
              fy="20"
              r="30"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="white" stopOpacity="0.3"></stop>
              <stop offset="50%" stopColor="white" stopOpacity="0.1"></stop>
              <stop offset="100%" stopColor="white" stopOpacity="0"></stop>
            </radialGradient>
            <radialGradient
              id={uid + "-2gradient-3"}
              data-key="gradient-3"
              cx="85"
              cy="50"
              fx="85"
              fy="50"
              xlinkHref={"#" + uid + "-2gradient-2"}
            ></radialGradient>
            <radialGradient
              id={uid + "-2gradient-4"}
              data-key="gradient-4"
              cx="50"
              cy="58"
              fx="50"
              fy="58"
              r="60"
              gradientTransform="translate(0 47) scale(1 0.2)"
              xlinkHref={"#" + uid + "-2gradient-3"}
            ></radialGradient>
            <linearGradient
              id={uid + "-2gradient-5"}
              data-key="gradient-5"
              x1="50"
              y1="90"
              x2="50"
              y2="10"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="black" stopOpacity="0.2"></stop>
              <stop offset="40%" stopColor="black" stopOpacity="0"></stop>
            </linearGradient>
          </defs>
          <g>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill="currentColor"
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-2gradient-1)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill="none"
              stroke="white"
              opacity="0.3"
              strokeWidth="3"
              filter={"url(#" + uid + "-2shine)"}
              mask={"url(#" + uid + "-2mask)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-2gradient-2)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-2gradient-3)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-2gradient-4)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-2gradient-5)"}
            ></path>
          </g>
        </svg>
        <svg
          id={uid + "-3pegtopthree"}
          data-key="pegtopthree"
          xmlns="http://www.w3.org/2000/svg"
          xmlnsXlink="http://www.w3.org/1999/xlink"
          viewBox="0 0 100 100"
        >
          <defs>
            <filter id={uid + "-3shine"} data-key="shine">
              <feGaussianBlur stdDeviation="3"></feGaussianBlur>
            </filter>
            <mask id={uid + "-3mask"} data-key="mask">
              <path
                d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
                fill="white"
              ></path>
            </mask>
            <radialGradient
              id={uid + "-3gradient-1"}
              data-key="gradient-1"
              cx="50"
              cy="66"
              fx="50"
              fy="66"
              r="30"
              gradientTransform="translate(0 35) scale(1 0.5)"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="black" stopOpacity="0.3"></stop>
              <stop offset="50%" stopColor="black" stopOpacity="0.1"></stop>
              <stop offset="100%" stopColor="black" stopOpacity="0"></stop>
            </radialGradient>
            <radialGradient
              id={uid + "-3gradient-2"}
              data-key="gradient-2"
              cx="55"
              cy="20"
              fx="55"
              fy="20"
              r="30"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="white" stopOpacity="0.3"></stop>
              <stop offset="50%" stopColor="white" stopOpacity="0.1"></stop>
              <stop offset="100%" stopColor="white" stopOpacity="0"></stop>
            </radialGradient>
            <radialGradient
              id={uid + "-3gradient-3"}
              data-key="gradient-3"
              cx="85"
              cy="50"
              fx="85"
              fy="50"
              xlinkHref={"#" + uid + "-3gradient-2"}
            ></radialGradient>
            <radialGradient
              id={uid + "-3gradient-4"}
              data-key="gradient-4"
              cx="50"
              cy="58"
              fx="50"
              fy="58"
              r="60"
              gradientTransform="translate(0 47) scale(1 0.2)"
              xlinkHref={"#" + uid + "-3gradient-3"}
            ></radialGradient>
            <linearGradient
              id={uid + "-3gradient-5"}
              data-key="gradient-5"
              x1="50"
              y1="90"
              x2="50"
              y2="10"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="black" stopOpacity="0.2"></stop>
              <stop offset="40%" stopColor="black" stopOpacity="0"></stop>
            </linearGradient>
          </defs>
          <g>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill="currentColor"
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-3gradient-1)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill="none"
              stroke="white"
              opacity="0.3"
              strokeWidth="3"
              filter={"url(#" + uid + "-3shine)"}
              mask={"url(#" + uid + "-3mask)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-3gradient-2)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-3gradient-3)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-3gradient-4)"}
            ></path>
            <path
              d="M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z"
              fill={"url(#" + uid + "-3gradient-5)"}
            ></path>
          </g>
        </svg>
      </div>
    </div>
  );
}
